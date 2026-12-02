import pg from 'pg';
import { getEnv } from './env';

const g = globalThis as unknown as { __askSaadPool?: pg.Pool };

/** One pool per server instance (kept across hot reloads in development). */
export function getPool(): pg.Pool {
  if (!g.__askSaadPool) {
    g.__askSaadPool = new pg.Pool({ connectionString: getEnv().DATABASE_URL, max: 5 });
  }
  return g.__askSaadPool;
}

export function toVector(v: number[]): string {
  return `[${v.join(',')}]`;
}
