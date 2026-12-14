import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/types";

/**
 * Fixed-window rate limit stored in PostgreSQL, so it holds across server instances. The increment is a single
 * atomic upsert. Returns whether the attempt is allowed. Exceeding the limit does not reveal which key tripped it.
 */
export async function consumeAttempt(
  db: AppDatabase,
  key: string,
  opts: { limit: number; windowMinutes: number },
): Promise<{ allowed: boolean; count: number }> {
  const minutes = Math.floor(opts.windowMinutes);
  const windowExpired = sql`rate_limit_buckets.window_start < now() - make_interval(mins => ${minutes})`;
  const raw = await db.execute(sql`
    insert into rate_limit_buckets (key, count, window_start)
    values (${key}, 1, now())
    on conflict (key) do update set
      count = case when ${windowExpired} then 1 else rate_limit_buckets.count + 1 end,
      window_start = case when ${windowExpired} then now() else rate_limit_buckets.window_start end
    returning count
  `);
  const result = raw as unknown as { rows: { count: number | string }[] };
  const count = Number(result.rows[0].count);
  return { allowed: count <= opts.limit, count };
}
