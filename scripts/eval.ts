import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { embed } from '../src/lib/ai';
import { getPool } from '../src/lib/db';
import { getEnv } from '../src/lib/env';
import { retrieve } from '../src/lib/retrieve';

type Case = { q: string; expectSource?: string; expectUnknown?: boolean };

/**
 * Retrieval-only evaluation (no chat model calls, so it is cheap): for each question, does the expected source
 * appear in the top results, and do out-of-scope questions correctly return nothing above MIN_SCORE?
 */
async function main() {
  const env = getEnv();
  const cases: Case[] = JSON.parse(readFileSync(join(process.cwd(), 'evals', 'questions.json'), 'utf8'));
  let pass = 0;

  for (const c of cases) {
    const [vec] = await embed([c.q]);
    const hits = await retrieve(vec, env.TOP_K, env.MIN_SCORE);
    const sources = [...new Set(hits.map((h) => h.source))];
    const ok = c.expectUnknown ? hits.length === 0 : !!c.expectSource && sources.includes(c.expectSource);
    if (ok) pass++;
    const best = hits[0] ? hits[0].score.toFixed(2) : '-';
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.q}  [best ${best}] -> ${sources.join(', ') || 'nothing'}${c.expectSource ? ` (want ${c.expectSource})` : ''}`);
  }

  console.log(`\n${pass}/${cases.length} passed (MIN_SCORE=${env.MIN_SCORE}, TOP_K=${env.TOP_K})`);
  await getPool().end();
  if (pass < cases.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
