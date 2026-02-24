import Redis from 'ioredis'
import { cfg } from '../config/env'

const mkClient = () =>
  new Redis(cfg.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
  })

export const rdb = mkClient()
export const rdbSub = mkClient()

rdb.on('error', (err) => process.stderr.write(`redis error: ${err.message}\n`))
rdbSub.on('error', (err) => process.stderr.write(`redis sub error: ${err.message}\n`))

export const KEYS = {
  leaderboard: (season = 'global') => `lb:${season}`,
  presence: (uid: string) => `presence:${uid}`,
  roomPlayers: (roomId: string) => `room:players:${roomId}`,
  rateLimitHit: (ip: string) => `rl:${ip}`,
  refreshToken: (uid: string) => `rt:${uid}`,
}

export const closeRedis = async () => {
  await rdb.quit()
  await rdbSub.quit()
}
