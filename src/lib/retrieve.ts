import { getPool, toVector } from './db';
import type { RetrievedChunk } from './prompt';

/** Every chunk of a note, in the order it is written. */
export async function allChunksOf(source: string): Promise<RetrievedChunk[]> {
  const { rows } = await getPool().query<RetrievedChunk>(
    `SELECT id::int AS id, source, title, heading, content, 0::float8 AS score
       FROM chunks WHERE source = $1 ORDER BY id`,
    [source]
  );
  return rows;
}

/** The first chunk of a note (for example the opening of "learning"), regardless of similarity. */
export async function firstChunkOf(source: string): Promise<RetrievedChunk[]> {
  const { rows } = await getPool().query<RetrievedChunk>(
    `SELECT id::int AS id, source, title, heading, content, 0::float8 AS score
       FROM chunks WHERE source = $1 ORDER BY id LIMIT 1`,
    [source]
  );
  return rows;
}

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
