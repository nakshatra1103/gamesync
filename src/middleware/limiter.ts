import { Request, Response, NextFunction } from 'express'
import { rdb, KEYS } from '../cache/client'
import { cfg } from '../config/env'
import { tooManyRequests } from '../utils/errors'

export const limiter = async (req: Request, _res: Response, next: NextFunction) => {
  const ip = req.ip ?? 'unknown'
  const key = KEYS.rateLimitHit(ip)

  try {
    const count = await rdb.incr(key)
    if (count === 1) await rdb.pexpire(key, cfg.RATE_LIMIT_WINDOW_MS)
    if (count > cfg.RATE_LIMIT_MAX) return next(tooManyRequests())
    next()
  } catch {
    next()
  }
}
