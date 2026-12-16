/**
 * Integration tests against the Neon TEST branch. They run only when NEON_TEST=1 and TEST_DATABASE_URL is set in
 * .env.local. They never read DATABASE_URL, the development string. Every row they create belongs to a user with a
 * unique address, and is removed at the end by deleting that user (cascades remove the rest).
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
import { consumeAttempt } from "@/lib/auth/rate-limit";
import { authenticate, createSession, registerUser, resolveSession, verifyEmailToken } from "@/lib/auth/service";
import { devOutbox, resetEmailSenderForTests } from "@/lib/auth/email";
import { createAccount, addCashFlow, cashBalance, getOwnedAccount, listCashFlows } from "@/lib/accounts/service";

neonConfig.webSocketConstructor = ws;

const envFile = path.join(process.cwd(), ".env.local");
if (process.env.NEON_TEST === "1" && fs.existsSync(envFile)) process.loadEnvFile(envFile);
const TEST_URL = process.env.TEST_DATABASE_URL;
const enabled = process.env.NEON_TEST === "1" && Boolean(TEST_URL);

const PASSWORD = "a long integration passphrase";
const stamp = Date.now();
const createdUserIds: string[] = [];

function uniqueEmail(tag: string) {
  return `neon-it-${tag}-${stamp}-${Math.random().toString(36).slice(2, 7)}@example.com`;
}

describe.skipIf(!enabled)("Neon test branch integration", () => {
  let pool: Pool;
  let db: AppDatabase;

  beforeAll(() => {
    if (!TEST_URL) return;
    // Refuse to run against anything other than the test string. Guards against a mis-set variable.
    if (TEST_URL === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL equals DATABASE_URL; refusing to run");
    pool = new Pool({ connectionString: TEST_URL });
    db = drizzle(pool, { schema: s }) as unknown as AppDatabase;
    resetEmailSenderForTests();
  });

  afterAll(async () => {
    for (const id of createdUserIds) {
      await db.delete(s.users).where(eq(s.users.id, id));
    }
    await pool?.end();
  });

  async function newUser(tag: string) {
    const email = uniqueEmail(tag);
    const outcome = await registerUser(db, { email, password: PASSWORD });
    expect(outcome.ok).toBe(true);
    const [row] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    createdUserIds.push(row.id);
    return { id: row.id, email };
  }

  it("persists a registration and reads it back over a new connection", async () => {
    const user = await newUser("persist");
    const fresh = new Pool({ connectionString: TEST_URL! });
    try {
      const rows = await fresh.query<{ email: string; email_verified_at: Date | null }>(
        "select email, email_verified_at from users where id = $1",
        [user.id],
      );
      expect(rows.rows).toHaveLength(1);
      expect(rows.rows[0].email).toBe(user.email);
      expect(rows.rows[0].email_verified_at).toBeNull();
    } finally {
      await fresh.end();
    }
  }, 60_000);

  it("enforces the CHECK constraint on starting balance on Neon", async () => {
    const user = await newUser("check");
    await expect(
      db.insert(s.tradingAccounts).values({
        userId: user.id,
        name: "Negative",
        type: "live",
        currency: "USD",
        startingBalance: "-1",
        openedOn: "2026-12-01",
      } as never),
    ).rejects.toThrow(/starting_balance|check/i);
  }, 60_000);

  it("enforces unique account names per user, and allows the same name for another user", async () => {
    const a = await newUser("uniq-a");
    const b = await newUser("uniq-b");
    const first = await createAccount(db, a.id, { name: "Main", type: "live", currency: "USD", startingBalance: "100", openedOn: "2026-12-01" } as never);
    expect(first.ok).toBe(true);
    const dup = await createAccount(db, a.id, { name: "Main", type: "live", currency: "USD", startingBalance: "100", openedOn: "2026-12-01" } as never);
    expect(dup.ok).toBe(false);
    const other = await createAccount(db, b.id, { name: "Main", type: "live", currency: "USD", startingBalance: "100", openedOn: "2026-12-01" } as never);
    expect(other.ok).toBe(true);
  }, 60_000);

  it("cash balance and cash flows persist and reconcile on Neon", async () => {
    const user = await newUser("cash");
    const created = await createAccount(db, user.id, { name: "Cash", type: "live", currency: "USD", startingBalance: "10000", openedOn: "2026-12-01" } as never);
    expect(created.ok).toBe(true);
    const accountId = (created as { ok: true; account: { id: string } }).account.id;
    await addCashFlow(db, user.id, accountId, { kind: "deposit", amount: "2500", occurredAt: new Date("2026-12-02T00:00:00Z") });
    await addCashFlow(db, user.id, accountId, { kind: "withdrawal", amount: "1000", occurredAt: new Date("2026-12-03T00:00:00Z") });
    const account = await getOwnedAccount(db, user.id, accountId);
    const flows = (await listCashFlows(db, user.id, accountId)) ?? [];
    expect(flows).toHaveLength(2);
    // 10000 + 2500 - 1000 = 11500
    expect(cashBalance(account!.startingBalance, flows).toFixed(2)).toBe("11500.00");
  }, 60_000);

  it("another user cannot read the account, and gets the same answer as a missing one", async () => {
    const owner = await newUser("iso-owner");
    const intruder = await newUser("iso-intruder");
    const created = await createAccount(db, owner.id, { name: "Private", type: "live", currency: "USD", startingBalance: "5", openedOn: "2026-12-01" } as never);
    const accountId = (created as { ok: true; account: { id: string } }).account.id;
    expect(await getOwnedAccount(db, intruder.id, accountId)).toBeNull();
    expect(await getOwnedAccount(db, intruder.id, "00000000-0000-4000-8000-000000000000")).toBeNull();
  }, 60_000);

  it("deleting a user removes their rows through the cascade", async () => {
    const user = await newUser("cascade");
    await createAccount(db, user.id, { name: "Gone", type: "live", currency: "USD", startingBalance: "1", openedOn: "2026-12-01" } as never);
    await db.delete(s.users).where(eq(s.users.id, user.id));
    createdUserIds.splice(createdUserIds.indexOf(user.id), 1);
    const left = await db.select({ id: s.tradingAccounts.id }).from(s.tradingAccounts).where(eq(s.tradingAccounts.userId, user.id));
    expect(left).toHaveLength(0);
  }, 60_000);

  it("the sign-in rate limit is exact under concurrency on Neon", async () => {
    const key = `neon-rate-${stamp}-${Math.random().toString(36).slice(2, 7)}`;
    const results = await Promise.all(
      Array.from({ length: 12 }, () => consumeAttempt(db, key, { limit: 5, windowMinutes: 15 })),
    );
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
  }, 60_000);

  it("registration, verification, sign-in and session resolution work end to end on Neon", async () => {
    const email = uniqueEmail("flow");
    expect((await registerUser(db, { email, password: PASSWORD })).ok).toBe(true);
    const [row] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    createdUserIds.push(row.id);

    const message = [...devOutbox()].reverse().find((m) => m.to === email && /Confirm/.test(m.subject));
    const token = message?.text.match(/token=([A-Za-z0-9_-]+)/)?.[1];
    expect(token).toBeTruthy();
    expect((await verifyEmailToken(db, token!)).ok).toBe(true);

    const signedIn = await authenticate(db, { email, password: PASSWORD });
    expect(signedIn.ok).toBe(true);
    const session = await createSession(db, (signedIn as { userId: string }).userId);
    const resolved = await resolveSession(db, session.token);
    expect(resolved).not.toBeNull();
  }, 60_000);
});

if (!enabled) {
  describe("Neon test branch integration (skipped)", () => {
    it("is skipped unless NEON_TEST=1 and TEST_DATABASE_URL are set", () => {
      expect(true).toBe(true);
    });
  });
}
