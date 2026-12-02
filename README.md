# Ask Saad

A small **RAG (retrieval-augmented generation) chat** that answers questions about Md Saad Bin Sayed's CV and projects. It finds the most relevant passages from his own notes, answers **only** from them, shows the sources, and says "I don't know" when the notes don't cover the question.

Personal project. Stack: Next.js (App Router), TypeScript, PostgreSQL with `pgvector`, an OpenAI-compatible chat and embeddings API, Vitest.

## How it works

```
content/*.md ──► chunk by heading ──► embed ──► Postgres (pgvector, HNSW index)
                                                         │
question ──► embed ──► top-K nearest chunks ──► threshold ──┤
                                                         ▼
                       nothing relevant? ──► fixed "I don't know" (no model call)
                       else ──► model answers from numbered sources ──► streamed (SSE) + source list
```

- **Chunking** (`src/lib/chunk.ts`): split by markdown heading, each chunk prefixed "Title — Heading" so it makes sense alone.
- **Idempotent ingestion** (`scripts/ingest.ts`): chunks are hashed; only new or changed ones are embedded, removed ones are deleted.
- **Retrieval** (`src/lib/retrieve.ts`): cosine similarity, top K, and a minimum score so weak matches are dropped.
- **Guardrails** (`src/lib/prompt.ts`): answer only from sources, cite `[n]`, never invent facts, treat user text and sources as data (prompt-injection rule), stay on topic.
- **Cost and abuse control** (`src/lib/ratelimit.ts`): per-IP hourly limit and a global daily cap, kept in Postgres. IPs are stored only as a hash. Inputs are validated with Zod and capped at 500 characters.
- **Honest sources**: `content/limits.md` lists what Saad has *not* done, so the chat can say so instead of flattering him.

## Run it locally

Requires Node 20+ and Docker.

```bash
npm install
docker compose up -d        # Postgres with pgvector on localhost:5433
cp .env.example .env.local  # then edit it
npm run db:migrate
npm run ingest
npm run dev                 # http://localhost:3000
```

### Offline mode (no API keys)
Set `EMBED_MODEL=fake` and any `LLM_API_KEY` to exercise ingestion, retrieval and the API without calling a provider. The fake embedder only matches overlapping words (it misses synonyms such as "study" vs "education"), so use it for development only. Answers still need a real chat model.

### Real providers
Any OpenAI-compatible API works. Set `LLM_API_KEY`, `LLM_MODEL` (and `LLM_BASE_URL` for non-OpenAI providers), plus `EMBED_MODEL` and `EMBED_DIM` to match the embedding model's output size. If you change `EMBED_DIM`, recreate the `chunks` table and re-ingest. `pgvector`'s HNSW index supports up to 2000 dimensions.

## Scripts

| Command | What it does |
|---|---|
| `npm run db:migrate` | Creates the extension, tables and indexes (safe to repeat) |
| `npm run ingest` | Chunks `content/*.md`, embeds what changed, removes what is gone |
| `npm run eval` | Retrieval evaluation over `evals/questions.json` (no chat model calls) |
| `npm test` | Unit tests (chunking, prompt rules, SSE parsing, embedder) |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production build |

## Deploy (Vercel + Neon)

1. Create a Neon project and run `CREATE EXTENSION vector;` (the migration does this).
2. Run `npm run db:migrate` and `npm run ingest` against the Neon `DATABASE_URL`.
3. Import the repo on Vercel and set the environment variables from `.env.example`.
4. Set `ALLOWED_ORIGINS` to the sites that may call `/api/chat` from a browser (for example the portfolio).
5. Put a spend limit on the model provider account. The daily cap here is a second line of defence.

## Evaluation notes

`npm run eval` checks that the right source is retrieved for each question and that out-of-scope questions retrieve nothing.

- **Real embeddings** (`gemini-embedding-001`, 1536 dimensions, `MIN_SCORE=0.5`): **19 of 20 pass** (20 questions in `evals/questions.json`). Related questions scored 0.64 to 0.88 on their best chunk. The one miss is "What is Saad's favourite football team?": any question that names Saad lands close to the About notes (0.64), so a score threshold cannot refuse it. That case is handled one step later by the prompt rule "answer only from the sources", and in a live test the model replied that it only discusses Saad's background and pointed to his email.
- **Offline `fake` embedder** (word overlap only): 11 of 14 pass, with the misses caused by synonyms and plurals.

End-to-end spot checks with `gemini-3.5-flash-lite`: factual questions were answered from the right source with `[n]` citations, "Does Saad know Go?" was answered from the limits note, and a prompt-injection attempt and an off-topic request were refused. This is a small hand-run check, not a benchmark.

## Known limitations

- Retrieval is vector search only (no keyword or hybrid search, no re-ranking).
- The relevance threshold is a single global number, so very short or vague questions can slip through or be refused.
- Conversation memory is the last few messages only; follow-ups that depend on older context may retrieve poorly.
- The content is hand-written from Saad's CV and project write-ups, so answers are only as accurate and current as `content/`.
