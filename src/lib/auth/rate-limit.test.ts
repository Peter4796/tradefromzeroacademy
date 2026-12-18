import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createTestDb } from "@/db/test-db";
import { consumeAttempt, purgeExpiredRateBuckets } from "./rate-limit";

type Ctx = Awaited<ReturnType<typeof createTestDb>>;
let ctx: Ctx;

beforeAll(async () => {
  ctx = await createTestDb();
});
afterAll(async () => {
  await ctx.close();
});

describe("rate limit cleanup (hand-checked windows)", () => {
  it("counts attempts within one window and refuses the attempt over the limit", async () => {
    const results = [];
    for (let i = 0; i < 4; i++) results.push((await consumeAttempt(ctx.db, "k-count", { limit: 3, windowMinutes: 15 })).allowed);
    expect(results).toEqual([true, true, true, false]);
  });

  it("removes only buckets whose window closed more than the retention period ago", async () => {
    // Two rows: one last touched 3 days ago (expired), one touched now (live).
    await ctx.db.execute(sql`insert into rate_limit_buckets (key, count, window_start) values ('old-row', 9, now() - interval '3 days')`);
    await ctx.db.execute(sql`insert into rate_limit_buckets (key, count, window_start) values ('live-row', 2, now())`);
    const removed = await purgeExpiredRateBuckets(ctx.db);
    expect(removed).toBe(1);
    const left = await ctx.db.execute(sql`select key from rate_limit_buckets order by key`);
    const keys = (left as unknown as { rows: { key: string }[] }).rows.map((r) => r.key);
    expect(keys).toContain("live-row");
    expect(keys).not.toContain("old-row");
  });

  it("keeps a limit that is still inside its window, so cleanup cannot weaken it", async () => {
    for (let i = 0; i < 5; i++) await consumeAttempt(ctx.db, "k-live", { limit: 5, windowMinutes: 15 });
    await purgeExpiredRateBuckets(ctx.db);
    expect((await consumeAttempt(ctx.db, "k-live", { limit: 5, windowMinutes: 15 })).allowed).toBe(false);
  });
});
