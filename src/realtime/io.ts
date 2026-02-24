import { Server as HttpServer } from 'http'
import { Server } from 'socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import { rdb, rdbSub } from '../cache/client'
import { cfg } from '../config/env'
import { verifyToken } from '../utils/jwt'
import { registerRoomEvents } from './room.events'
import { registerGameEvents } from './game.events'

export let io: Server

export const initSocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: cfg.CORS_ORIGINS.split(','),
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25_000,
    pingTimeout: 10_000,
  })

  io.adapter(createAdapter(rdb, rdbSub))

  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string | undefined
    if (!token) return next(new Error('token required'))

    try {
      const user = verifyToken(token)
      socket.data.user = user
      next()
    } catch {
      next(new Error('token has gone stale'))
    }
  })

  io.on('connection', socket => {
    registerRoomEvents(io, socket)
    registerGameEvents(io, socket)

    socket.on('disconnect', () => {
      const uid = socket.data.user?.id
      if (uid) socket.broadcast.emit('player:offline', { userId: uid })
    })
  })

  return io
}
