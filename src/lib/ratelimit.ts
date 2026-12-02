import { sha256 } from './chunk';
import { getPool } from './db';
import { getEnv } from './env';

type Unit = 'hour' | 'day';

/** Atomically counts one hit in the current hour/day window and returns the new count. */
async function hit(key: string, unit: Unit): Promise<number> {
  const { rows } = await getPool().query<{ count: number }>(
    `INSERT INTO rate_limits (key, window_start, count)
     VALUES ($1, date_trunc('${unit}', now()), 1)
     ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1
     RETURNING count`,
    [key]
  );
  return rows[0].count;
}

export type Decision = { ok: true } | { ok: false; reason: 'ip' | 'daily' };

/**
 * Per-IP hourly limit, then a global daily cap so the public chat can never spend more than a fixed number of
 * model calls per day. IPs are stored only as a hash.
 */
export async function allowRequest(ip: string): Promise<Decision> {
  const env = getEnv();
  if ((await hit(`ip:${sha256(ip).slice(0, 32)}`, 'hour')) > env.IP_HOURLY_LIMIT) return { ok: false, reason: 'ip' };
  if ((await hit('global', 'day')) > env.DAILY_CALL_LIMIT) return { ok: false, reason: 'daily' };
  if (Math.random() < 0.01) {
    await getPool().query(`DELETE FROM rate_limits WHERE window_start < now() - interval '3 days'`);
  }
  return { ok: true };
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] ?? req.headers.get('x-real-ip') ?? 'unknown').trim() || 'unknown';
}
