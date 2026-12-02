-- Applied by `npm run db:migrate`. __DIM__ is replaced by EMBED_DIM. Safe to run repeatedly.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS chunks (
  id          bigserial PRIMARY KEY,
  source      text        NOT NULL,            -- file name without extension
  title       text        NOT NULL,
  heading     text        NOT NULL,
  content     text        NOT NULL,
  hash        text        NOT NULL UNIQUE,     -- sha256 of content + embedding model
  embedding   vector(__DIM__) NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS chunks_source_idx ON chunks (source);

-- Per-IP hourly counters and one global daily counter (the cost cap).
CREATE TABLE IF NOT EXISTS rate_limits (
  key           text        NOT NULL,
  window_start  timestamptz NOT NULL,
  count         integer     NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);
