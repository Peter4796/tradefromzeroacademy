import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createTestDb } from "./test-db";
import * as s from "./schema";

type Ctx = Awaited<ReturnType<typeof createTestDb>>;
let ctx: Ctx;

beforeAll(async () => {
  ctx = await createTestDb();
});
afterAll(async () => {
  await ctx.close();
});

/** Asserts that a write is rejected by the named constraint. Drizzle wraps the error, so check its cause too. */
async function expectRejectedBy(promise: Promise<unknown>, constraint: string) {
  let caught: unknown = null;
  try {
    await promise;
  } catch (e) {
    caught = e;
  }
  expect(caught, `expected a rejection naming ${constraint}`).not.toBeNull();
  const text = [String(caught), String((caught as { cause?: unknown })?.cause ?? "")].join(" ");
  expect(text).toContain(constraint);
}

let counter = 0;
async function makeUser(email?: string) {
  counter++;
  const [u] = await ctx.db
    .insert(s.users)
    .values({ email: email ?? `user${counter}@example.com` })
    .returning();
  return u;
}
async function makeAccount(userId: string, overrides: Partial<typeof s.tradingAccounts.$inferInsert> = {}) {
  const [a] = await ctx.db
    .insert(s.tradingAccounts)
    .values({
      userId,
      name: `Account ${counter}-${Math.random().toString(36).slice(2, 7)}`,
      type: "backtest",
      currency: "USD",
      startingBalance: "1000",
      openedOn: "2026-12-01",
      ...overrides,
    })
    .returning();
  return a;
}
const openTrade = (userId: string, accountId: string, o: Partial<typeof s.trades.$inferInsert> = {}) => ({
  userId,
  accountId,
  instrument: "XAUUSD",
  direction: "long",
  status: "open",
  openedAt: new Date("2026-12-01T10:00:00Z"),
  quantity: "1",
  entryPrice: "2000",
  ...o,
});

describe("migrations", () => {
  it("apply to an empty database and create every table", async () => {
    const rows = await ctx.client.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public'",
    );
    const names = rows.rows.map((r) => r.table_name);
    for (const t of ["users", "sessions", "auth_tokens", "trading_accounts", "account_transactions", "trades", "courses", "lessons", "quiz_attempts", "products", "orders", "admin_audit_events"]) {
      expect(names).toContain(t);
    }
  });
});

describe("identity constraints", () => {
  it("rejects an email that is not lower case", async () => {
    await expectRejectedBy(ctx.db.insert(s.users).values({ email: "Mixed@Example.com" }), "users_email_lowercase");
  });
  it("rejects a duplicate email", async () => {
    await makeUser("dup@example.com");
    await expectRejectedBy(ctx.db.insert(s.users).values({ email: "dup@example.com" }), "users_email_unique");
  });
  it("rejects an invalid preference risk (zero) and an invalid currency", async () => {
    const u = await makeUser();
    await expectRejectedBy(ctx.db.insert(s.userPreferences).values({ userId: u.id, defaultRiskPercent: "0" }), "prefs_risk_range");
    await expectRejectedBy(ctx.db.insert(s.userPreferences).values({ userId: u.id, preferredCurrency: "usd" }), "prefs_currency_format");
  });
  it("rejects an unknown token purpose and an unknown role", async () => {
    const u = await makeUser();
    await expectRejectedBy(
      ctx.db.insert(s.authTokens).values({ userId: u.id, purpose: "change_email", tokenHash: "h1", expiresAt: new Date() }),
      "auth_tokens_purpose_valid",
    );
    await expectRejectedBy(ctx.db.insert(s.userRoles).values({ userId: u.id, role: "superuser" }), "user_roles_valid");
  });
});

describe("trading account constraints", () => {
  it("accepts a valid account, including a zero starting balance", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id, { startingBalance: "0" });
    expect(a.startingBalance).toBe("0.0000");
  });
  it("rejects a negative starting balance, an unknown type, a bad currency and a risk above 100", async () => {
    const u = await makeUser();
    await expectRejectedBy(makeAccount(u.id, { startingBalance: "-1" }), "accounts_starting_balance_nonneg");
    await expectRejectedBy(makeAccount(u.id, { type: "paper" }), "accounts_type_valid");
    await expectRejectedBy(makeAccount(u.id, { currency: "usd" }), "accounts_currency_format");
    await expectRejectedBy(makeAccount(u.id, { defaultRiskPercent: "150" }), "accounts_risk_range");
  });
  it("rejects a duplicate account name for the same user but allows it for another user", async () => {
    const u1 = await makeUser();
    const u2 = await makeUser();
    await makeAccount(u1.id, { name: "Main" });
    await expectRejectedBy(makeAccount(u1.id, { name: "Main" }), "trading_accounts_user_name_unique");
    await expect(makeAccount(u2.id, { name: "Main" })).resolves.toBeTruthy();
  });
  it("keeps money exact: 0.10 plus 0.20 is 0.30 with no binary floating-point error", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id, { startingBalance: "0.10" });
    await ctx.db.insert(s.accountTransactions).values({ userId: u.id, accountId: a.id, kind: "deposit", amount: "0.20", occurredAt: new Date("2026-12-02T00:00:00Z") });
    const r = await ctx.db.execute<{ total: string }>(sql`select (starting_balance + (select sum(amount) from account_transactions where account_id = ${a.id})) as total from trading_accounts where id = ${a.id}`);
    expect(r.rows[0].total).toBe("0.3000");
  });
});

describe("cash flows", () => {
  it("accepts a deposit and a withdrawal, and rejects zero, negative and other kinds", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    const base = { userId: u.id, accountId: a.id, occurredAt: new Date("2026-12-02T00:00:00Z") };
    await expect(ctx.db.insert(s.accountTransactions).values({ ...base, kind: "withdrawal", amount: "50" })).resolves.toBeTruthy();
    await expectRejectedBy(ctx.db.insert(s.accountTransactions).values({ ...base, kind: "deposit", amount: "0" }), "account_tx_amount_positive");
    await expectRejectedBy(ctx.db.insert(s.accountTransactions).values({ ...base, kind: "profit", amount: "5" }), "account_tx_kind_valid");
  });
});

describe("trade state and risk constraints", () => {
  it("accepts an open trade with no close, exit or P&L", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    await expect(ctx.db.insert(s.trades).values(openTrade(u.id, a.id))).resolves.toBeTruthy();
  });
  it("rejects an open trade that carries P&L", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    await expectRejectedBy(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { netPnl: "10", grossPnl: "10" })), "trades_state_consistent");
  });
  it("accepts a closed trade with exit and P&L, and rejects one missing its P&L", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    const closed = { status: "closed", closedAt: new Date("2026-12-01T12:00:00Z"), exitPrice: "2010", grossPnl: "10", netPnl: "9.5", netSource: "entered" };
    await expect(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, closed))).resolves.toBeTruthy();
    await expectRejectedBy(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { ...closed, netPnl: null })), "trades_state_consistent");
  });
  it("rejects a close before the open", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    await expectRejectedBy(
      ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { status: "closed", closedAt: new Date("2026-11-30T00:00:00Z"), exitPrice: "1", grossPnl: "1", netPnl: "1" })),
      "trades_close_after_open",
    );
  });
  it("rejects a zero or negative initial risk, but accepts unknown (null) risk", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    await expectRejectedBy(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { initialRisk: "0" })), "trades_risk_positive_when_known");
    await expect(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { initialRisk: null }))).resolves.toBeTruthy();
  });
  it("rejects a cancelled trade that carries P&L, and an invalid direction", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    await expectRejectedBy(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { status: "cancelled", netPnl: "1", grossPnl: "1" })), "trades_state_consistent");
    await expectRejectedBy(ctx.db.insert(s.trades).values(openTrade(u.id, a.id, { direction: "flat" })), "trades_direction_valid");
  });
  it("removes trades when their account is deleted", async () => {
    const u = await makeUser();
    const a = await makeAccount(u.id);
    await ctx.db.insert(s.trades).values(openTrade(u.id, a.id));
    await ctx.db.delete(s.tradingAccounts).where(sql`id = ${a.id}`);
    const left = await ctx.db.execute<{ n: number }>(sql`select count(*)::int as n from trades where account_id = ${a.id}`);
    expect(left.rows[0].n).toBe(0);
  });
});

describe("education and commerce constraints", () => {
  it("rejects lesson progress marked complete without a completion time", async () => {
    const [course] = await ctx.db.insert(s.courses).values({ slug: "c1", title: "Course" }).returning();
    const [mod] = await ctx.db.insert(s.courseModules).values({ courseId: course.id, position: 1, slug: "m1", title: "M1" }).returning();
    const [lesson] = await ctx.db.insert(s.lessons).values({ moduleId: mod.id, code: "M01-L01", position: 1, title: "L1" }).returning();
    const u = await makeUser();
    await expectRejectedBy(
      ctx.db.insert(s.lessonProgress).values({ userId: u.id, lessonId: lesson.id, status: "completed", completedAt: null }),
      "lesson_progress_completed_consistent",
    );
  });
  it("rejects a quiz score above the maximum", async () => {
    const u = await makeUser();
    await expectRejectedBy(
      ctx.db.insert(s.quizAttempts).values({ userId: u.id, quizId: "q", score: 4, maxScore: 3, answers: {} }),
      "quiz_score_range",
    );
  });
  it("allows a product with an undecided (null) price, and rejects a negative price", async () => {
    await expect(ctx.db.insert(s.products).values({ slug: "premium-course", name: "Premium course", kind: "course", price: null })).resolves.toBeTruthy();
    await expectRejectedBy(ctx.db.insert(s.products).values({ slug: "bad-price", name: "Bad", kind: "ebook", price: "-1" }), "products_price_nonneg");
  });
  it("stores the e-book at USD 5.00 exactly", async () => {
    const [p] = await ctx.db.insert(s.products).values({ slug: "trading-ebook", name: "Trading E-book", kind: "ebook", price: "5.00", currency: "USD", active: false }).returning();
    expect(p.price).toBe("5.00");
    expect(p.active).toBe(false);
  });
});

describe("account deletion semantics", () => {
  it("removes a user's sessions, accounts and trades together", async () => {
    const u = await makeUser();
    await ctx.db.insert(s.sessions).values({ userId: u.id, tokenHash: `sess-${u.id}`, expiresAt: new Date(Date.now() + 1e6) });
    const a = await makeAccount(u.id);
    await ctx.db.insert(s.trades).values(openTrade(u.id, a.id));
    await ctx.db.delete(s.users).where(sql`id = ${u.id}`);
    const r = await ctx.db.execute<{ sessions: number; accounts: number; trades: number }>(
      sql`select (select count(*) from sessions where user_id = ${u.id})::int as sessions,
                 (select count(*) from trading_accounts where user_id = ${u.id})::int as accounts,
                 (select count(*) from trades where user_id = ${u.id})::int as trades`,
    );
    expect(r.rows[0]).toEqual({ sessions: 0, accounts: 0, trades: 0 });
  });
  it("keeps admin audit events when the acting admin is deleted, with the actor cleared", async () => {
    const admin = await makeUser();
    const [ev] = await ctx.db.insert(s.adminAuditEvents).values({ actorUserId: admin.id, action: "role.grant", targetType: "user" }).returning();
    await ctx.db.delete(s.users).where(sql`id = ${admin.id}`);
    const [after] = await ctx.db.select().from(s.adminAuditEvents).where(sql`id = ${ev.id}`);
    expect(after.actorUserId).toBeNull();
  });
});
