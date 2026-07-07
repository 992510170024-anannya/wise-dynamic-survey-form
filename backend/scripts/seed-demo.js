import dotenv from 'dotenv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(backendRoot, '..');

dotenv.config({ path: path.join(backendRoot, '.env') });
dotenv.config();

const connectionString = process.env.DATABASE_URL || process.env.PG_CONNECTION_STRING;
const seedFile = path.join(projectRoot, 'database', 'seeds', 'demo_templates_and_submissions.sql');
const sql = await fs.readFile(seedFile, 'utf8');
const poolConfig = connectionString
  ? { connectionString }
  : {
      host: process.env.DB_HOST || process.env.PGHOST || 'localhost',
      port: Number(process.env.DB_PORT || process.env.PGPORT || 5432),
      database: process.env.DB_NAME || process.env.PGDATABASE || 'wise_survey',
      user: process.env.DB_USER || process.env.PGUSER,
      password: String(process.env.DB_PASSWORD || process.env.PGPASSWORD || ''),
    };
const pool = new pg.Pool({
  ...poolConfig,
  connectionTimeoutMillis: Number(process.env.PGCONNECT_TIMEOUT_MS || 10000),
});

try {
  await pool.query(sql);
  console.log('Demo templates and submissions seeded successfully.');
} finally {
  await pool.end();
}