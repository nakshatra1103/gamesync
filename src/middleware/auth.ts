import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { cfg } from '../config';
import { unauthorized } from '../utils/errors';
import type { JwtPayload, AuthUser } from '../types';

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(unauthorized());

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, cfg.JWT_SECRET) as JwtPayload;
    req.user = { id: decoded.sub, username: decoded.username } satisfies AuthUser;
    next();
  } catch {
    next(unauthorized());
  }
}
