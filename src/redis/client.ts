import Redis from 'ioredis';
import { cfg } from '../config';
import { log } from '../utils/logger';

const makeClient = (label: string) => {
  const client = new Redis(cfg.REDIS_URL, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    retryStrategy: (times) => Math.min(times * 100, 3000),
  });
  client.on('error', (err) => log.error({ err, label }, 'redis error'));
  client.on('connect', () => log.debug({ label }, 'redis connected'));
  return client;
};

export const redis    = makeClient('primary');
export const redisSub = makeClient('subscriber');
export const redisPub = makeClient('publisher');

export async function connectRedis() {
  const tryConnect = async (client: Redis) => {
    if (client.status === 'ready' || client.status === 'connecting') return
    await client.connect()
  }
  await Promise.all([tryConnect(redis), tryConnect(redisSub), tryConnect(redisPub)])
}

export const KEYS = {
  leaderboard: (season: string) => `gs:lb:${season}`,
  presence:    (uid: string)    => `gs:presence:${uid}`,
  roomLock:    (roomId: string) => `gs:lock:room:${roomId}`,
  rateLimit:   (uid: string)    => `gs:rl:${uid}`,
  roomChannel: (roomId: string) => `gs:room:${roomId}`,
} as const;
