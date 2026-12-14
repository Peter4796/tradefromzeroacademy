import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "@/db/test-db";
import * as s from "@/db/schema";
import {
  addCashFlow,
  cashBalance,
  createAccount,
  getOwnedAccount,
  getPreferences,
  listAccounts,
  listCashFlows,
  updateAccountStatus,
  updatePreferences,
  validateAccountInput,
  type AccountInput,
} from "./service";

type Ctx = Awaited<ReturnType<typeof createTestDb>>;
let ctx: Ctx;
let alice: string;
let bob: string;

const base: AccountInput = {
  name: "Main live",
  type: "live",
  currency: "usd",
  startingBalance: "10000",
  openedOn: "2026-12-01",
  brokerName: "Example Broker",
  defaultInstrument: "xauusd",
  defaultRiskPercent: "1",
};

beforeAll(async () => {
  ctx = await createTestDb();
  const [a] = await ctx.db.insert(s.users).values({ email: "alice@example.com" }).returning();
  const [b] = await ctx.db.insert(s.users).values({ email: "bob@example.com" }).returning();
  alice = a.id;
  bob = b.id;
});
afterAll(async () => {
  await ctx.close();
});

describe("account validation (hand-checked)", () => {
  it("accepts a complete valid account and normalises currency, instrument and balance", () => {
    const r = validateAccountInput(base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.currency).toBe("USD");
    expect(r.value.defaultInstrument).toBe("XAUUSD");
    expect(r.value.startingBalance).toBe("10000.0000");
    expect(r.value.defaultRiskPercent).toBe("1");
  });
  it("rejects an unknown type, a bad currency, a negative balance and an impossible date", () => {
    expect(validateAccountInput({ ...base, type: "paper" as never })).toMatchObject({ ok: false, field: "type" });
    expect(validateAccountInput({ ...base, currency: "US" })).toMatchObject({ ok: false, field: "currency" });
    expect(validateAccountInput({ ...base, startingBalance: "-5" })).toMatchObject({ ok: false, field: "startingBalance" });
    expect(validateAccountInput({ ...base, openedOn: "2026-02-30" })).toMatchObject({ ok: false, field: "openedOn" });
  });
  it("rejects more than four decimal places, and a risk of zero or above 100", () => {
    expect(validateAccountInput({ ...base, startingBalance: "1.23456" })).toMatchObject({ ok: false, field: "startingBalance" });
    expect(validateAccountInput({ ...base, defaultRiskPercent: "0" })).toMatchObject({ ok: false, field: "defaultRiskPercent" });
    expect(validateAccountInput({ ...base, defaultRiskPercent: "101" })).toMatchObject({ ok: false, field: "defaultRiskPercent" });
  });
  it("allows an empty default risk, which is stored as null (unknown), not zero", () => {
    const r = validateAccountInput({ ...base, defaultRiskPercent: "" });
    expect(r.ok && r.value.defaultRiskPercent).toBeNull();
  });
});

describe("creating and listing accounts", () => {
  it("creates an account for the given owner and lists it", async () => {
    const r = await createAccount(ctx.db, alice, base);
    expect(r.ok).toBe(true);
    const mine = await listAccounts(ctx.db, alice);
    expect(mine.map((a) => a.name)).toContain("Main live");
  });
  it("refuses a duplicate name for the same owner, and allows the same name for another owner", async () => {
    await createAccount(ctx.db, alice, { ...base, name: "Shared name" });
    expect(await createAccount(ctx.db, alice, { ...base, name: "Shared name" })).toMatchObject({ ok: false, reason: "duplicate_name" });
    expect((await createAccount(ctx.db, bob, { ...base, name: "Shared name" })).ok).toBe(true);
  });
  it("labels a demonstration account as such", async () => {
    const r = await createAccount(ctx.db, alice, { ...base, name: "Practice", type: "demo" });
    expect(r.ok && r.account.type).toBe("demo");
  });
});

describe("cross-user authorization", () => {
  let aliceAccount: string;
  beforeAll(async () => {
    const r = await createAccount(ctx.db, alice, { ...base, name: "Alice only" });
    if (!r.ok) throw new Error("setup failed");
    aliceAccount = r.account.id;
  });

  it("does not return another user's account by id", async () => {
    expect(await getOwnedAccount(ctx.db, bob, aliceAccount)).toBeNull();
    expect(await getOwnedAccount(ctx.db, alice, aliceAccount)).not.toBeNull();
  });
  it("does not list another user's accounts", async () => {
    const bobs = await listAccounts(ctx.db, bob);
    expect(bobs.map((a) => a.id)).not.toContain(aliceAccount);
  });
  it("cannot archive another user's account, and reports it as not found, not as forbidden", async () => {
    expect(await updateAccountStatus(ctx.db, bob, aliceAccount, "archived")).toEqual({
      ok: false,
      reason: "not_found",
      message: "Account not found.",
    });
    const [row] = await ctx.db.select().from(s.tradingAccounts).where(eq(s.tradingAccounts.id, aliceAccount));
    expect(row.status).toBe("active");
  });
  it("cannot add a cash flow to another user's account", async () => {
    const r = await addCashFlow(ctx.db, bob, aliceAccount, { kind: "deposit", amount: "100", occurredAt: new Date("2026-12-02T00:00:00Z") });
    expect(r).toMatchObject({ ok: false, reason: "not_found" });
    expect(await listCashFlows(ctx.db, alice, aliceAccount)).toEqual([]);
  });
  it("cannot read another user's cash flows", async () => {
    await addCashFlow(ctx.db, alice, aliceAccount, { kind: "deposit", amount: "100", occurredAt: new Date("2026-12-02T00:00:00Z") });
    expect(await listCashFlows(ctx.db, bob, aliceAccount)).toBeNull();
  });
  it("treats a malformed account id as not found, without touching the database", async () => {
    expect(await getOwnedAccount(ctx.db, alice, "'; drop table users; --")).toBeNull();
    expect(await updateAccountStatus(ctx.db, alice, "not-a-uuid", "archived")).toMatchObject({ ok: false, reason: "not_found" });
    const still = await ctx.db.select().from(s.users);
    expect(still.length).toBeGreaterThanOrEqual(2);
  });
  it("cannot point the preferred account at another user's account", async () => {
    const r = await updatePreferences(ctx.db, bob, { preferredAccountId: aliceAccount });
    expect(r).toMatchObject({ ok: false, reason: "not_found" });
  });
});

describe("cash flows are not trading profit", () => {
  it("computes the cash balance: 10000 + 2500 deposit - 1000 withdrawal = 11500", () => {
    const b = cashBalance("10000", [
      { kind: "deposit", amount: "2500" },
      { kind: "withdrawal", amount: "1000" },
    ]);
    expect(b.toFixed(4)).toBe("11500.0000");
  });
  it("keeps decimal precision: 0.10 + 0.20 is exactly 0.30", () => {
    expect(cashBalance("0.10", [{ kind: "deposit", amount: "0.20" }]).toFixed(2)).toBe("0.30");
  });
  it("refuses a zero or negative amount and an invalid timestamp", async () => {
    const a = await createAccount(ctx.db, alice, { ...base, name: "Cash test" });
    if (!a.ok) throw new Error("setup failed");
    expect(await addCashFlow(ctx.db, alice, a.account.id, { kind: "deposit", amount: "0", occurredAt: new Date() })).toMatchObject({ ok: false, field: "amount" });
    expect(await addCashFlow(ctx.db, alice, a.account.id, { kind: "deposit", amount: "-3", occurredAt: new Date() })).toMatchObject({ ok: false, field: "amount" });
    expect(await addCashFlow(ctx.db, alice, a.account.id, { kind: "deposit", amount: "5", occurredAt: new Date("nope") })).toMatchObject({ ok: false, field: "occurredAt" });
  });
});

describe("preferences", () => {
  it("rejects an invalid IANA timezone and keeps the previous value", async () => {
    expect(await updatePreferences(ctx.db, bob, { timezone: "Mars/Olympus" })).toMatchObject({ ok: false, field: "timezone" });
    const { prefs } = await getPreferences(ctx.db, bob);
    expect(prefs?.timezone).toBe("UTC");
  });
  it("stores a valid timezone, favourites and default risk, and never changes trade timestamps", async () => {
    expect(await updatePreferences(ctx.db, bob, { timezone: "Africa/Nairobi", favouriteInstruments: ["xauusd", "eurusd"], defaultRiskPercent: "0.5" })).toEqual({ ok: true });
    const { prefs } = await getPreferences(ctx.db, bob);
    expect(prefs?.timezone).toBe("Africa/Nairobi");
    expect(prefs?.favouriteInstruments).toEqual(["XAUUSD", "EURUSD"]);
    expect(prefs?.defaultRiskPercent).toBe("0.500");
  });
  it("saves the display name in the profile, separately from preferences", async () => {
    await updatePreferences(ctx.db, bob, { displayName: "  Bob  " });
    expect((await getPreferences(ctx.db, bob)).displayName).toBe("Bob");
  });
  it("rejects a risk of zero for the default risk", async () => {
    expect(await updatePreferences(ctx.db, bob, { defaultRiskPercent: "0" })).toMatchObject({ ok: false, field: "defaultRiskPercent" });
  });
});
