import OpenAI from 'openai';
import { getEnv } from './env';
import { sha256 } from './chunk';

let llm: OpenAI | null = null;
let embedder: OpenAI | null = null;

export function getLlm(): OpenAI {
  if (!llm) {
    const env = getEnv();
    llm = new OpenAI({ apiKey: env.LLM_API_KEY, baseURL: env.LLM_BASE_URL });
  }
  return llm;
}

function getEmbedClient(): OpenAI {
  if (!embedder) {
    const env = getEnv();
    embedder = new OpenAI({ apiKey: env.EMBED_API_KEY ?? env.LLM_API_KEY, baseURL: env.EMBED_BASE_URL });
  }
  return embedder;
}

const STOPWORDS = new Set(
  'a an and are as at be by for from has have he his how i in is it of on or saad that the this to was what when where which who with does did do you your about tell me'.split(' ')
);

/**
 * Offline development embedder: hashes words into a fixed-size vector and normalises it. It only captures word
 * overlap, so it is for testing the pipeline without an API key. Never use it in production.
 */
export function fakeEmbed(text: string, dim: number): number[] {
  const v = new Array<number>(dim).fill(0);
  for (const token of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    if (STOPWORDS.has(token) || token.length < 2) continue;
    v[parseInt(sha256(token).slice(0, 8), 16) % dim] += 1;
  }
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

/** Embeds texts in batches. Throws a clear error if the model's output size does not match EMBED_DIM. */
export async function embed(texts: string[]): Promise<number[][]> {
  const env = getEnv();
  if (env.EMBED_MODEL === 'fake') return texts.map((t) => fakeEmbed(t, env.EMBED_DIM));

  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 64) {
    const res = await getEmbedClient().embeddings.create({
      model: env.EMBED_MODEL,
      input: texts.slice(i, i + 64),
      ...(env.EMBED_SEND_DIMENSIONS === 'true' ? { dimensions: env.EMBED_DIM } : {}),
    });
    for (const d of res.data) {
      if (d.embedding.length !== env.EMBED_DIM) {
        throw new Error(`Embedding size ${d.embedding.length} does not match EMBED_DIM=${env.EMBED_DIM}`);
      }
      out.push(d.embedding);
    }
  }
  return out;
}
