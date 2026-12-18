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
  // Occasional cleanup keeps the table small without a separate job. Rows are only removed once their window
  // has closed for longer than the retention period, so no live limit is ever weakened.
  if (Math.random() < PURGE_PROBABILITY) await purgeExpiredRateBuckets(db);
  return { allowed: count <= opts.limit, count };
}

/** Longest window used anywhere in the app is 60 minutes. Rows idle for a day are safe to delete. */
export const RATE_BUCKET_RETENTION_HOURS = 24;
const PURGE_PROBABILITY = 0.02;

/** Deletes buckets whose window closed more than the retention period ago. Returns the number removed. */
export async function purgeExpiredRateBuckets(db: AppDatabase, retentionHours = RATE_BUCKET_RETENTION_HOURS): Promise<number> {
  const raw = await db.execute(sql`
    delete from rate_limit_buckets
    where window_start < now() - make_interval(hours => ${Math.floor(retentionHours)})
    returning key
  `);
  const result = raw as unknown as { rows: unknown[] };
  return result.rows.length;
}
