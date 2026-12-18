/**
 * Journal performance benchmark. Runs ONLY against the in-process PGlite test database (never Neon, never production).
 * Seeds SYNTHETIC trades for one synthetic user, then times the operations a trader uses.
 * Numbers are relative. In-process PGlite is slower than hosted Postgres and runs on one core, so absolute times
 * are not predictions for production.
 */
import { createTestDb } from "@/db/test-db";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { sql } from "drizzle-orm";
import { createAccount } from "@/lib/accounts/service";
import { listTrades, closedTradesForAccount } from "@/lib/journal/trades-service";
import { dashboardStats } from "@/lib/journal/stats";
import { calendarMonth } from "@/lib/journal/stats";
import { exportTradesCsv } from "@/lib/journal/transfer-service";

const SIZES = (process.env.BENCH_SIZES ?? "100,1000,5000,10000").split(",").map(Number);
const ITER = Number(process.env.BENCH_ITER ?? 3);

function ms(start: bigint) { return Number(process.hrtime.bigint() - start) / 1e6; }
async function time<T>(fn: () => Promise<T>): Promise<{ ms: number; value: T }> {
  const t = process.hrtime.bigint();
  const value = await fn();
  return { ms: ms(t), value };
}
function median(xs: number[]) { const a = [...xs].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; }

async function seed(db: AppDatabase, userId: string, accountIds: string[], n: number) {
  const instruments = ["XAUUSD", "EURUSD", "GBPUSD", "NASDAQ", "USDJPY", "AUDUSD", "BTCUSD", "US30"];
  const base = Date.UTC(2025, 0, 1);
  const rows: (typeof s.trades.$inferInsert)[] = [];
  for (let i = 0; i < n; i++) {
    const pnl = ((i * 37) % 201) - 100; // deterministic synthetic results, -100..100
    const closed = new Date(base + i * 47 * 60 * 1000);
    rows.push({
      userId, accountId: accountIds[i % accountIds.length], instrument: instruments[i % instruments.length],
      direction: i % 2 ? "long" : "short", status: "closed",
      closedAt: closed, openedAt: new Date(closed.getTime() - 15 * 60 * 1000),
      grossPnl: String(pnl + 1), commission: "1", netPnl: String(pnl), netSource: "entered",
      initialRisk: i % 4 === 0 ? null : "50", session: ["london", "new_york", "asia"][i % 3],
      planFollowed: i % 5 === 0 ? null : i % 3 !== 0, fomo: i % 7 === 0 ? true : null,
    });
  }
  for (let i = 0; i < rows.length; i += 500) await db.insert(s.trades).values(rows.slice(i, i + 500));
}

async function main() {
  const out: Record<string, Record<string, number>> = {};
  for (const size of SIZES) {
    const ctx = await createTestDb();
    try {
      const db: AppDatabase = ctx.db;
      const [u] = await db.insert(s.users).values({ email: `bench-${size}@example.com` }).returning();
      await db.insert(s.userPreferences).values({ userId: u.id });
      const accountIds: string[] = [];
      for (const name of ["Bench A", "Bench B"]) {
        const a = await createAccount(db, u.id, { name, type: "live", currency: "USD", startingBalance: "10000", openedOn: "2025-01-01" });
        if (!a.ok) throw new Error("account");
        accountIds.push(a.account.id);
      }
      const seedT = await time(() => seed(db, u.id, accountIds, size));
      const r: Record<string, number> = { seed_ms: Math.round(seedT.ms) };
      const acc = accountIds[0];

      const measure = async (label: string, fn: () => Promise<unknown>) => {
        const samples: number[] = [];
        for (let i = 0; i < ITER; i++) samples.push((await time(fn)).ms);
        r[label] = Math.round(median(samples) * 10) / 10;
      };
      await measure("history_page1_default", () => listTrades(db, u.id, {}, "closed_desc", 1));
      await measure("history_filtered_instrument_outcome", () => listTrades(db, u.id, { accountId: acc, instrument: "XAUUSD", outcome: "loss" }, "closed_desc", 1));
      await measure("history_deep_page", () => listTrades(db, u.id, {}, "closed_desc", Math.ceil(size / 50) > 1 ? 2 : 1));
      await measure("analytics_load_and_stats", async () => {
        const trades = await closedTradesForAccount(db, u.id, acc);
        return dashboardStats({ trades, startingBalance: "10000", cashFlows: [] });
      });
      await measure("calendar_month", async () => {
        const trades = await closedTradesForAccount(db, u.id, acc);
        return calendarMonth(trades, "Europe/London", 2025, 3);
      });
      await measure("csv_export", () => exportTradesCsv(db, u.id, acc));

      // Query plan for the default history query, to check index use.
      const plan = await db.execute(sql`explain select t.id from trades t where t.user_id = ${u.id} and t.status = 'closed' order by t.closed_at desc, t.id desc limit 50`);
      const planRows = (plan as unknown as { rows?: Record<string, string>[] }).rows ?? [];
      const planText = planRows.map((x) => x["QUERY PLAN"]).join("\n");
      r.plan_uses_index = /Index/.test(planText) ? 1 : 0;
      out[String(size)] = r;
      console.log(`size=${size}`, JSON.stringify(r));
      if (size === SIZES[SIZES.length - 1]) console.log("PLAN:\n" + planText);
    } finally {
      await ctx.close();
    }
  }
  console.log("RESULTS_JSON " + JSON.stringify(out));
}
main().catch((e) => { console.error(e); process.exit(1); });
