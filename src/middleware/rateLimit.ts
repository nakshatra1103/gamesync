import { Request, Response, NextFunction } from 'express';
import { redis, KEYS } from '../redis/client';

interface RateLimitOpts {
  windowSecs: number;
  max: number;
}

export function rateLimit({ windowSecs, max }: RateLimitOpts) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const uid = req.user?.id ?? req.ip ?? 'anon';
    const key = KEYS.rateLimit(uid);

    try {
      const current = await redis.incr(key);
      if (current === 1) await redis.expire(key, windowSecs);
      if (current > max) {
        res.set('Retry-After', String(windowSecs));
        res.status(429).json({ error: 'Too many requests' });
        return;
      }
    } catch {
      // Redis down — fail open, log upstream
    }
    next();
  };
}
