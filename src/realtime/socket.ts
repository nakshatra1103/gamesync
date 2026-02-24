import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { createAdapter } from '@socket.io/redis-adapter';
import { cfg } from '../config';
import { redisPub, redisSub, redis, KEYS } from '../redis/client';
import { matchQueue } from '../workers/match.worker';
import { log } from '../utils/logger';
import type { JwtPayload } from '../types';

interface GameSocket extends Socket {
  userId: string;
  username: string;
}

export function attachSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: '*' },
    pingTimeout: 20000,
    pingInterval: 10000,
  });

  io.adapter(createAdapter(redisPub, redisSub));

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('no_token'));

    try {
      const payload = jwt.verify(token, cfg.JWT_SECRET) as JwtPayload;
      (socket as GameSocket).userId   = payload.sub;
      (socket as GameSocket).username = payload.username;
      next();
    } catch {
      next(new Error('bad_token'));
    }
  });

  io.on('connection', (rawSocket) => {
    const socket = rawSocket as GameSocket;
    log.debug({ userId: socket.userId }, 'ws connected');

    void redis.set(KEYS.presence(socket.userId), '1', 'EX', 60);

    const heartbeat = setInterval(() => {
      void redis.set(KEYS.presence(socket.userId), '1', 'EX', 60);
    }, 25_000);

    socket.on('room:join', (roomId: string) => {
      void socket.join(roomId);
      io.to(roomId).emit('room:player_joined', { userId: socket.userId, username: socket.username });
      log.debug({ userId: socket.userId, roomId }, 'joined room');
    });

    socket.on('room:leave', (roomId: string) => {
      void socket.leave(roomId);
      io.to(roomId).emit('room:player_left', { userId: socket.userId });
    });

    socket.on('game:event', (data: { roomId: string; type: string; payload: unknown; seq: number }) => {
      if (!data.roomId || !data.type || typeof data.seq !== 'number') return;
      io.to(data.roomId).emit('game:event', {
        userId: socket.userId,
        type: data.type,
        payload: data.payload,
        seq: data.seq,
        ts: Date.now(),
      });
    });

    socket.on('match:finish', async (data: { matchId: string; loserId: string }) => {
      if (!data.matchId || !data.loserId) return;
      try {
        await matchQueue.add('process', {
          matchId: data.matchId,
          winnerId: socket.userId,
          loserId: data.loserId,
        });
        io.to(data.matchId).emit('match:processing', { matchId: data.matchId });
      } catch (err) {
        log.error({ err }, 'failed to queue match');
      }
    });

    socket.on('disconnect', () => {
      clearInterval(heartbeat);
      void redis.del(KEYS.presence(socket.userId));
      log.debug({ userId: socket.userId }, 'ws disconnected');
    });
  });

  return io;
}
