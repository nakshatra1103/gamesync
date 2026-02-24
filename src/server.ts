import http from 'http';
import { buildApp } from './app';
import { cfg } from './config';
import { checkDb } from './db/pool';
import { connectRedis } from './redis/client';
import { attachSocketServer } from './realtime/socket';
import { startMatchWorker } from './workers/match.worker';
import { log } from './utils/logger';

async function boot() {
  await checkDb();
  log.info('postgres ok');

  await connectRedis();
  log.info('redis ok');

  const app = buildApp();
  const httpServer = http.createServer(app);
  attachSocketServer(httpServer);
  startMatchWorker();

  httpServer.listen(cfg.PORT, () => {
    log.info({ port: cfg.PORT, env: cfg.NODE_ENV }, 'gamesync running');
  });

  const shutdown = async (sig: string) => {
    log.info({ sig }, 'shutdown signal received');
    httpServer.close(async () => {
      await Promise.allSettled([
        import('./db/pool').then(m => m.db.end()),
      ]);
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT',  () => void shutdown('SIGINT'));
}

boot().catch((err) => {
  log.fatal({ err }, 'boot failed');
  process.exit(1);
});
