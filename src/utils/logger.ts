import pino from 'pino';
import { cfg } from '../config';

export const log = pino({
  level: cfg.NODE_ENV === 'production' ? 'info' : 'debug',
  transport: cfg.NODE_ENV !== 'production'
    ? { target: 'pino-pretty', options: { colorize: true, ignore: 'pid,hostname' } }
    : undefined,
  base: { service: 'gamesync' },
});
