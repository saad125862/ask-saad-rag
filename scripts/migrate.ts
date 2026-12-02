import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.');
  const dim = Number(process.env.EMBED_DIM || 1536);
  if (!Number.isInteger(dim) || dim < 1 || dim > 2000) throw new Error('EMBED_DIM must be an integer from 1 to 2000.');

  const sql = readFileSync(join(process.cwd(), 'db', 'schema.sql'), 'utf8').replaceAll('__DIM__', String(dim));
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(sql);
    console.log(`Schema applied (vector size ${dim}).`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
