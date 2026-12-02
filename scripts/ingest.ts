import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { embed } from '../src/lib/ai';
import { chunkMarkdown, type Chunk } from '../src/lib/chunk';
import { getPool, toVector } from '../src/lib/db';
import { getEnv } from '../src/lib/env';

/**
 * Reads content/*.md, splits it into chunks, embeds only the chunks that are new or changed (matched by hash),
 * inserts them, and removes chunks that no longer exist in the files. Safe to run repeatedly.
 */
async function main() {
  const env = getEnv();
  const dir = join(process.cwd(), 'content');
  const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();

  const salt = `${env.EMBED_MODEL}:${env.EMBED_DIM}`;
  const chunks: Chunk[] = files.flatMap((f) => chunkMarkdown(basename(f, '.md'), readFileSync(join(dir, f), 'utf8'), { salt }));
  if (chunks.length === 0) throw new Error('No content found in ./content');

  const pool = getPool();
  const { rows } = await pool.query<{ hash: string }>('SELECT hash FROM chunks');
  const existing = new Set(rows.map((r) => r.hash));
  const current = new Set(chunks.map((c) => c.hash));

  const fresh = chunks.filter((c) => !existing.has(c.hash));
  const stale = [...existing].filter((h) => !current.has(h));

  if (fresh.length) {
    const vectors = await embed(fresh.map((c) => c.content));
    for (let i = 0; i < fresh.length; i++) {
      const c = fresh[i];
      await pool.query(
        `INSERT INTO chunks (source, title, heading, content, hash, embedding)
         VALUES ($1, $2, $3, $4, $5, $6::vector) ON CONFLICT (hash) DO NOTHING`,
        [c.source, c.title, c.heading, c.content, c.hash, toVector(vectors[i])]
      );
    }
  }
  if (stale.length) await pool.query('DELETE FROM chunks WHERE hash = ANY($1::text[])', [stale]);

  console.log(
    `Files: ${files.length} | chunks: ${chunks.length} | added: ${fresh.length} | removed: ${stale.length} | unchanged: ${chunks.length - fresh.length}`
  );
  await pool.end();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
