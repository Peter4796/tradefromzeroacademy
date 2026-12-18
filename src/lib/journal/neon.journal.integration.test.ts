/**
 * Journal integration against the Neon TEST branch. Runs only with NEON_TEST=1 and TEST_DATABASE_URL in .env.local.
 * Never reads DATABASE_URL. Every row belongs to a unique test user, removed in afterAll (cascades remove the rest).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as s from "@/db/schema";
import type { AppDatabase } from "@/db/types";
import { createAccount } from "@/lib/accounts/service";
import { registerUser } from "@/lib/auth/service";
import { createTrade, getOwnedTrade, listTrades } from "./trades-service";
import { resetEmailSenderForTests } from "@/lib/auth/email";

neonConfig.webSocketConstructor = ws;

const envFile = path.join(process.cwd(), ".env.local");
if (process.env.NEON_TEST === "1" && fs.existsSync(envFile)) process.loadEnvFile(envFile);
const TEST_URL = process.env.TEST_DATABASE_URL;
const enabled = process.env.NEON_TEST === "1" && Boolean(TEST_URL);
const PASSWORD = "a long integration passphrase";
const stamp = Date.now();
const createdUserIds: string[] = [];

describe.skipIf(!enabled)("journal on the Neon test branch", () => {
  let pool: Pool;
  let db: AppDatabase;

  beforeAll(() => {
    if (TEST_URL === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL equals DATABASE_URL; refusing to run");
    pool = new Pool({ connectionString: TEST_URL! });
    db = drizzle(pool, { schema: s }) as unknown as AppDatabase;
    resetEmailSenderForTests();
  });

  afterAll(async () => {
    for (const id of createdUserIds) await db.delete(s.users).where(eq(s.users.id, id));
    await pool?.end();
  });

  async function user(tag: string) {
    const email = `neon-journal-${tag}-${stamp}-${Math.random().toString(36).slice(2, 7)}@example.com`;
    expect((await registerUser(db, { email, password: PASSWORD })).ok).toBe(true);
    const [row] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    createdUserIds.push(row.id);
    return row.id;
  }

  // A remote branch can take several seconds to wake from idle; allow for it.
  it("five simultaneous identical submissions create exactly one trade on the remote branch", async () => {
    const u = await user("race");
    const acc = await createAccount(db, u, { name: "Race", type: "live", currency: "USD", startingBalance: "1000", openedOn: "2026-12-01" });
    if (!acc.ok) throw new Error("setup");
    const input = { accountId: acc.account.id, instrument: "XAUUSD", side: "buy", closedLocal: "2026-12-14T10:00", timezone: "UTC", netPnl: "42.5", clientRequestId: `race-${stamp}-0001` };
    const results = await Promise.all(Array.from({ length: 5 }, () => createTrade(db, u, input)));
    expect(results.every((r) => r.ok)).toBe(true);
    expect(results.filter((r) => r.ok && !r.duplicate)).toHaveLength(1);
    const rows = await db.select().from(s.trades).where(eq(s.trades.userId, u));
    expect(rows).toHaveLength(1);
    expect(rows[0].netPnl).toBe("42.5000");
  }, 90_000);

  it("another user cannot read or list the trade, and the value persists over a new connection", async () => {
    const owner = await user("owner");
    const other = await user("other");
    const acc = await createAccount(db, owner, { name: "Owned", type: "live", currency: "EUR", startingBalance: "500", openedOn: "2026-12-01" });
    if (!acc.ok) throw new Error("setup");
    const r = await createTrade(db, owner, { accountId: acc.account.id, instrument: "EURUSD", side: "sell", closedLocal: "2026-12-15T09:30", timezone: "Europe/Berlin", netPnl: "-10", clientRequestId: `owned-${stamp}` });
    if (!r.ok) throw new Error("setup");
    expect(await getOwnedTrade(db, other, r.trade.id)).toBeNull();
    expect((await listTrades(db, other, {}, "closed_desc", 1)).rows.some((x) => x.trade.id === r.trade.id)).toBe(false);
    const fresh = new Pool({ connectionString: TEST_URL! });
    try {
      const rows = await fresh.query<{ net_pnl: string; closed_at: Date }>("select net_pnl, closed_at from trades where id = $1", [r.trade.id]);
      expect(rows.rows[0].net_pnl).toBe("-10.0000");
      // 09:30 in Berlin in December is 08:30 UTC.
      expect(rows.rows[0].closed_at.toISOString()).toBe("2026-12-15T08:30:00.000Z");
    } finally {
      await fresh.end();
    }
  }, 90_000);
});
