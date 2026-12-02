import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  LLM_API_KEY: z.string().min(1),
  LLM_BASE_URL: z.string().url().optional(),
  LLM_MODEL: z.string().default('gpt-4o-mini'),
  EMBED_API_KEY: z.string().optional(),
  EMBED_BASE_URL: z.string().url().optional(),
  // Use "fake" for offline development: a deterministic hashed bag-of-words embedder (not for production).
  EMBED_MODEL: z.string().default('text-embedding-3-small'),
  EMBED_DIM: z.coerce.number().int().min(1).max(2000).default(1536),
  // Set to "true" for models whose default size is above 2000 (for example Gemini embeddings) so we request EMBED_DIM.
  EMBED_SEND_DIMENSIONS: z.enum(['true', 'false']).default('false'),
  TOP_K: z.coerce.number().int().min(1).max(10).default(5),
  MIN_SCORE: z.coerce.number().min(0).max(1).default(0.25),
  DAILY_CALL_LIMIT: z.coerce.number().int().min(1).default(300),
  IP_HOURLY_LIMIT: z.coerce.number().int().min(1).default(20),
  ALLOWED_ORIGINS: z.string().default(''),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

/** Parsed lazily so `next build` and unit tests do not need real secrets. Empty strings count as unset. */
export function getEnv(): Env {
  if (cached) return cached;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== undefined && v !== ''));
  const parsed = schema.safeParse(clean);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment: ${missing}`);
  }
  cached = parsed.data;
  return cached;
}

export function allowedOrigins(env: Pick<Env, 'ALLOWED_ORIGINS'>): string[] {
  return env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
}
