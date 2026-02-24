import { Pool } from 'pg';
import { cfg } from '../config';
import { log } from '../utils/logger';

export const db = new Pool({
  connectionString: cfg.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

db.on('error', (err) => {
  log.error({ err }, 'idle pg client error');
});

export async function checkDb(): Promise<void> {
  const client = await db.connect();
  await client.query('SELECT 1');
  client.release();
}
