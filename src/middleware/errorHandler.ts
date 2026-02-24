import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { log } from '../utils/logger';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message, code: err.code });
    return;
  }

  log.error({ err }, 'unhandled error');
  res.status(500).json({ error: 'Something broke on our end' });
}
