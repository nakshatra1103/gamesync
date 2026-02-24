import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler';
import authRouter        from './modules/auth/auth.router';
import roomsRouter       from './modules/rooms/rooms.router';
import leaderboardRouter from './modules/leaderboard/leaderboard.router';

export function buildApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.static('public'));

  app.get('/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));

  app.use('/api/auth',        authRouter);
  app.use('/api/rooms',       roomsRouter);
  app.use('/api/leaderboard', leaderboardRouter);

  app.use(errorHandler);

  return app;
}
