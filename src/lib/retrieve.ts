import { getPool, toVector } from './db';
import type { RetrievedChunk } from './prompt';

/** Nearest chunks by cosine similarity (1 = identical). Weak matches below minScore are dropped. */
export async function retrieve(queryVector: number[], k: number, minScore: number): Promise<RetrievedChunk[]> {
  const { rows } = await getPool().query<RetrievedChunk>(
    `SELECT id::int AS id, source, title, heading, content,
            (1 - (embedding <=> $1::vector))::float8 AS score
       FROM chunks
      ORDER BY embedding <=> $1::vector
      LIMIT $2`,
    [toVector(queryVector), k]
  );
  return rows.filter((r) => r.score >= minScore);
}
