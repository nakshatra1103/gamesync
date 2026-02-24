import fs from 'fs';
import path from 'path';
import { db } from './pool';
import { log } from '../utils/logger';

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function run() {
  const client = await db.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version    VARCHAR(64) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const { rows } = await client.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version'
    );
    const applied = new Set(rows.map(r => r.version));

    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (version) VALUES ($1)',
        [file]
      );
      await client.query('COMMIT');
      log.info(`migration applied: ${file}`);
    }

    log.info('all migrations up to date');
  } catch (err) {
    await client.query('ROLLBACK');
    log.error({ err }, 'migration failed');
    process.exit(1);
  } finally {
    client.release();
    await db.end();
  }
}

run();
