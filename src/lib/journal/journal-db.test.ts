import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/test-db";
import * as s from "@/db/schema";
import { createAccount, getPreferences, updatePreferences } from "@/lib/accounts/service";
import { MemoryAttachmentStore } from "@/lib/storage/attachment-store";
import { createTrade, deleteTrade, getOwnedTrade, listTrades, updateTrade, closedTradesForAccount, recentInstruments } from "./trades-service";
import { eq } from "drizzle-orm";
import { createStrategy, listStrategies, updateStrategyRules, setStrategyArchived } from "./strategies-service";
import { addAttachment, readAttachment, listAttachments, deleteAttachment } from "./attachments-service";
import { saveDailyReflection, getDailyReflection, saveWeeklyReview, saveMonthlyReview, getWeeklyReview, getMonthlyReview, mondayOf } from "./reflections-service";
import { exportTradesCsv, planImport, commitImport } from "./transfer-service";
import { purgeUserAttachments } from "./attachments-service";
import { deleteUserAccount } from "@/lib/auth/service";
import { hashPassword } from "@/lib/auth/password";
import { parseCsv } from "./csv";
import type { TradeFormInput } from "./trade-input";

type Ctx = Awaited<ReturnType<typeof createTestDb>>;
let ctx: Ctx;
let alice: string;
let bob: string;
let aliceAccount: string;
let bobAccount: string;
const store = new MemoryAttachmentStore();

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);

function quick(over: Partial<TradeFormInput> = {}): TradeFormInput {
  return { accountId: aliceAccount, instrument: "xauusd", side: "buy", closedLocal: "2026-12-14T10:00", timezone: "UTC", netPnl: "100", ...over };
}

beforeAll(async () => {
  ctx = await createTestDb();
  const [a] = await ctx.db.insert(s.users).values({ email: "alice@example.com" }).returning();
  const [b] = await ctx.db.insert(s.users).values({ email: "bob@example.com" }).returning();
  alice = a.id;
  bob = b.id;
  await ctx.db.insert(s.userPreferences).values([{ userId: alice }, { userId: bob }]);
  const acc = (name: string) => ({ name, type: "live" as const, currency: "USD", startingBalance: "1000", openedOn: "2026-12-01" });
  const a1 = await createAccount(ctx.db, alice, acc("Alice main"));
  aliceAccount = a1.ok ? a1.account.id : "";
  const b1 = await createAccount(ctx.db, bob, acc("Bob main"));
  bobAccount = b1.ok ? b1.account.id : "";
});
afterAll(async () => {
  await ctx.close();
});

describe("quick log persistence", () => {
  it("saves a minimal closed trade and reads it back with its values", async () => {
    const r = await createTrade(ctx.db, alice, quick({ clientRequestId: "req-minimal-0001" }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.duplicate).toBe(false);
    const view = await getOwnedTrade(ctx.db, alice, r.trade.id);
    expect(view?.trade.instrument).toBe("XAUUSD");
    expect(view?.trade.netPnl).toBe("100.0000");
    expect(view?.trade.netSource).toBe("entered");
    expect(view?.trade.closedAt?.toISOString()).toBe("2026-12-14T10:00:00.000Z");
    expect(view?.trade.entryPrice).toBeNull();
    expect(view?.trade.planFollowed).toBeNull();
  });

  it("remembers the account for the next entry", async () => {
    const prefs = await getPreferences(ctx.db, alice);
    expect(prefs.prefs.preferredAccountId).toBe(aliceAccount);
  });

  it("a repeated submission with the same key creates nothing new", async () => {
    const again = await createTrade(ctx.db, alice, quick({ clientRequestId: "req-minimal-0001", netPnl: "999" }));
    expect(again.ok && again.duplicate).toBe(true);
    const rows = await ctx.db.select().from(s.trades).where(eq(s.trades.userId, alice));
    expect(rows.filter((r) => r.clientRequestId === "req-minimal-0001")).toHaveLength(1);
    expect(rows.find((r) => r.clientRequestId === "req-minimal-0001")?.netPnl).toBe("100.0000");
  });

  it("simultaneous identical submissions create exactly one trade", async () => {
    const key = "req-race-000000001";
    const results = await Promise.all(Array.from({ length: 6 }, () => createTrade(ctx.db, alice, quick({ clientRequestId: key, netPnl: "42" }))));
    expect(results.every((r) => r.ok)).toBe(true);
    expect(results.filter((r) => r.ok && !r.duplicate)).toHaveLength(1);
    const rows = await ctx.db.select().from(s.trades).where(eq(s.trades.clientRequestId, key));
    expect(rows).toHaveLength(1);
  });

  it("the same key used by another user creates a separate trade for that user", async () => {
    const bobTrade = await createTrade(ctx.db, bob, { ...quick({ accountId: bobAccount, clientRequestId: "req-minimal-0001" }) });
    expect(bobTrade.ok && bobTrade.duplicate).toBe(false);
  });

  it("refuses an account that is not owned, with a field message", async () => {
    const r = await createTrade(ctx.db, alice, quick({ accountId: bobAccount }));
    expect(r.ok).toBe(false);
    if (!r.ok && r.reason === "invalid_input") expect(r.errors.accountId).toBeTruthy();
  });

  it("refuses invalid input and persists nothing", async () => {
    const before = await ctx.db.select().from(s.trades);
    const r = await createTrade(ctx.db, alice, quick({ netPnl: "", grossPnl: "" }));
    expect(r.ok).toBe(false);
    const after = await ctx.db.select().from(s.trades);
    expect(after).toHaveLength(before.length);
  });

  it("records the instrument in recent instruments", async () => {
    expect(await recentInstruments(ctx.db, alice)).toContain("XAUUSD");
  });
});

describe("editing with a version check", () => {
  let tradeId = "";
  let version = 0;
  beforeAll(async () => {
    const r = await createTrade(ctx.db, alice, quick({ instrument: "EURUSD", netPnl: "10", clientRequestId: "req-edit-000001" }));
    if (r.ok) {
      tradeId = r.trade.id;
      version = r.trade.version;
    }
  });

  it("applies an edit when the version matches, and increments the version", async () => {
    const r = await updateTrade(ctx.db, alice, tradeId, quick({ instrument: "EURUSD", netPnl: "15", version: String(version), tags: "breakout" }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.trade.version).toBe(version + 1);
    const view = await getOwnedTrade(ctx.db, alice, tradeId);
    expect(view?.trade.netPnl).toBe("15.0000");
    expect(view?.tags).toEqual(["breakout"]);
  });

  it("refuses a stale edit and leaves the stored trade unchanged", async () => {
    const r = await updateTrade(ctx.db, alice, tradeId, quick({ instrument: "EURUSD", netPnl: "-999", version: String(version) }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("stale");
    const view = await getOwnedTrade(ctx.db, alice, tradeId);
    expect(view?.trade.netPnl).toBe("15.0000");
  });

  it("two concurrent edits from the same version: exactly one applies", async () => {
    const current = await getOwnedTrade(ctx.db, alice, tradeId);
    const v = current!.trade.version;
    const [a, b] = await Promise.all([
      updateTrade(ctx.db, alice, tradeId, quick({ instrument: "EURUSD", netPnl: "20", version: String(v) })),
      updateTrade(ctx.db, alice, tradeId, quick({ instrument: "EURUSD", netPnl: "30", version: String(v) })),
    ]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
  });
});

describe("ownership: every trade operation is owner-only", () => {
  let aliceTrade = "";
  beforeAll(async () => {
    const r = await createTrade(ctx.db, alice, quick({ instrument: "GBPUSD", netPnl: "5", clientRequestId: "req-owner-000001" }));
    if (r.ok) aliceTrade = r.trade.id;
  });

  it("another user cannot read, edit or delete the trade; each gets the same not-found answer", async () => {
    expect(await getOwnedTrade(ctx.db, bob, aliceTrade)).toBeNull();
    const edit = await updateTrade(ctx.db, bob, aliceTrade, quick({ accountId: bobAccount, version: "1", netPnl: "1" }));
    expect(edit).toMatchObject({ ok: false, reason: "not_found" });
    const del = await deleteTrade(ctx.db, bob, aliceTrade);
    expect(del).toMatchObject({ ok: false, reason: "not_found" });
    const missing = await deleteTrade(ctx.db, bob, "00000000-0000-4000-8000-000000000000");
    expect(missing).toMatchObject({ ok: false, reason: "not_found" });
  });

  it("another user's list does not include the trade", async () => {
    const list = await listTrades(ctx.db, bob, {}, "closed_desc", 1);
    expect(list.rows.some((r) => r.trade.id === aliceTrade)).toBe(false);
  });

  it("a malformed id is refused without a database error", async () => {
    expect(await getOwnedTrade(ctx.db, alice, "not-a-uuid")).toBeNull();
  });

  it("deleting removes the trade and its tags; the owner can delete", async () => {
    const r = await createTrade(ctx.db, alice, quick({ instrument: "USDJPY", netPnl: "3", tags: "a-tag", clientRequestId: "req-del-0000001" }));
    if (!r.ok) throw new Error("setup");
    const del = await deleteTrade(ctx.db, alice, r.trade.id);
    expect(del.ok).toBe(true);
    expect(await getOwnedTrade(ctx.db, alice, r.trade.id)).toBeNull();
    const tags = await ctx.db.select().from(s.tradeTags).where(eq(s.tradeTags.tradeId, r.trade.id));
    expect(tags).toHaveLength(0);
  });
});

describe("filtering, sorting and paging", () => {
  beforeAll(async () => {
    await createTrade(ctx.db, alice, quick({ instrument: "NASDAQ", netPnl: "-40", closedLocal: "2026-12-20T09:00", session: "london", planFollowed: "no", tags: "fomo-check", clientRequestId: "req-filter-0001" }));
    await createTrade(ctx.db, alice, quick({ instrument: "NASDAQ", netPnl: "0", closedLocal: "2026-12-21T09:00", clientRequestId: "req-filter-0002" }));
  });

  it("filters by instrument and outcome", async () => {
    const wins = await listTrades(ctx.db, alice, { accountId: aliceAccount, instrument: "nasdaq", outcome: "loss" }, "closed_desc", 1);
    expect(wins.total).toBe(1);
    const be = await listTrades(ctx.db, alice, { accountId: aliceAccount, instrument: "NASDAQ", outcome: "breakeven" }, "closed_desc", 1);
    expect(be.total).toBe(1);
  });

  it("filters by a closed-time range (lower bound inclusive, upper exclusive)", async () => {
    const r = await listTrades(ctx.db, alice, { from: new Date("2026-12-20T00:00:00Z"), to: new Date("2026-12-21T00:00:00Z") }, "closed_asc", 1);
    expect(r.rows.map((x) => x.trade.instrument)).toEqual(["NASDAQ"]);
    expect(r.total).toBe(1);
  });

  it("filters by session, plan adherence and tag", async () => {
    expect((await listTrades(ctx.db, alice, { session: "london" }, "closed_desc", 1)).total).toBe(1);
    expect((await listTrades(ctx.db, alice, { planFollowed: "no" }, "closed_desc", 1)).total).toBe(1);
    expect((await listTrades(ctx.db, alice, { planFollowed: "not_assessed" }, "closed_desc", 1)).total).toBeGreaterThan(0);
    const tagged = await listTrades(ctx.db, alice, { tag: "FOMO-check" }, "closed_desc", 1);
    expect(tagged.rows[0].tags).toEqual(["fomo-check"]);
  });

  it("sorts by net result ascending", async () => {
    const r = await listTrades(ctx.db, alice, { accountId: aliceAccount, instrument: "NASDAQ" }, "net_asc", 1);
    expect(r.rows[0].trade.netPnl).toBe("-40.0000");
  });
});

describe("strategies are versioned", () => {
  let strategyId = "";
  let v1 = "";
  it("creates a strategy with version 1 and uses it on a trade", async () => {
    const created = await createStrategy(ctx.db, alice, "Breakout retest", "Enter on retest of the broken level.");
    if (!created.ok) throw new Error("setup");
    strategyId = created.strategy.id;
    v1 = created.version.id;
    const r = await createTrade(ctx.db, alice, quick({ instrument: "EURUSD", netPnl: "7", strategyId, clientRequestId: "req-strat-0001" }));
    expect(r.ok && r.trade.strategyVersionId).toBe(v1);
  });

  it("editing the rules creates version 2; the old trade keeps version 1", async () => {
    const upd = await updateStrategyRules(ctx.db, alice, strategyId, "Enter on retest, with volume confirmation.");
    expect(upd.ok && upd.created).toBe(true);
    const oldTrade = await ctx.db.select().from(s.trades).where(eq(s.trades.clientRequestId, "req-strat-0001"));
    expect(oldTrade[0].strategyVersionId).toBe(v1);
    const list = await listStrategies(ctx.db, alice);
    expect(list.find((x) => x.id === strategyId)?.versionNumber).toBe(2);
    expect(list.find((x) => x.id === strategyId)?.tradeCount).toBe(1);
  });

  it("unchanged text creates no version", async () => {
    const same = await updateStrategyRules(ctx.db, alice, strategyId, "Enter on retest, with volume confirmation.");
    expect(same.ok && same.created).toBe(false);
  });

  it("another user cannot attach a trade to, edit, or archive this strategy", async () => {
    const r = await createTrade(ctx.db, bob, quick({ accountId: bobAccount, strategyId, clientRequestId: "req-strat-bob01" }));
    expect(r.ok).toBe(false);
    expect(await updateStrategyRules(ctx.db, bob, strategyId, "hijack")).toMatchObject({ ok: false, reason: "not_found" });
    expect(await setStrategyArchived(ctx.db, bob, strategyId, true)).toMatchObject({ ok: false, reason: "not_found" });
  });

  it("archiving stops new trades using the strategy", async () => {
    await setStrategyArchived(ctx.db, alice, strategyId, true);
    const r = await createTrade(ctx.db, alice, quick({ instrument: "EURUSD", netPnl: "1", strategyId, clientRequestId: "req-strat-arch1" }));
    expect(r.ok).toBe(false);
  });

  it("a duplicate strategy name is refused", async () => {
    const r = await createStrategy(ctx.db, alice, "Breakout retest", null);
    expect(r).toMatchObject({ ok: false, reason: "duplicate_name" });
  });
});

describe("screenshots", () => {
  let tradeId = "";
  beforeAll(async () => {
    const r = await createTrade(ctx.db, alice, quick({ instrument: "AUDUSD", netPnl: "2", clientRequestId: "req-att-000001" }));
    if (r.ok) tradeId = r.trade.id;
  });

  it("stores a PNG privately and returns it to the owner", async () => {
    const a = await addAttachment(ctx.db, store, alice, tradeId, { kind: "before", displayName: "../chart.png", bytes: PNG });
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    expect(a.attachment.storageKey.startsWith(`${alice}/${tradeId}/`)).toBe(true);
    expect(a.attachment.displayName).toBe("..chart.png");
    const file = await readAttachment(ctx.db, store, alice, a.attachment.id);
    expect(file?.mimeType).toBe("image/png");
    expect(file?.bytes).toEqual(PNG);
  });

  it("another user cannot read, list, add to or delete the screenshot", async () => {
    const list = await listAttachments(ctx.db, alice, tradeId);
    const id = list[0].id;
    expect(await readAttachment(ctx.db, store, bob, id)).toBeNull();
    expect(await listAttachments(ctx.db, bob, tradeId)).toEqual([]);
    expect(await addAttachment(ctx.db, store, bob, tradeId, { kind: "after", displayName: "x", bytes: PNG })).toMatchObject({ ok: false, reason: "not_found" });
    expect(await deleteAttachment(ctx.db, store, bob, id)).toMatchObject({ ok: false, reason: "not_found" });
  });

  it("refuses a file that is not an image, whatever its name", async () => {
    const html = new TextEncoder().encode("<!DOCTYPE html><script>x</script>");
    const r = await addAttachment(ctx.db, store, alice, tradeId, { kind: "after", displayName: "shot.png", bytes: html });
    expect(r).toMatchObject({ ok: false, reason: "invalid_input" });
  });

  it("enforces the six-per-trade limit", async () => {
    for (let i = 1; i < 6; i++) await addAttachment(ctx.db, store, alice, tradeId, { kind: "other", displayName: `s${i}`, bytes: PNG });
    const seventh = await addAttachment(ctx.db, store, alice, tradeId, { kind: "other", displayName: "s7", bytes: PNG });
    expect(seventh).toMatchObject({ ok: false, reason: "invalid_input" });
  });

  it("deleting removes the row and the stored file", async () => {
    const list = await listAttachments(ctx.db, alice, tradeId);
    const keyBefore = store.files.size;
    const r = await deleteAttachment(ctx.db, store, alice, list[0].id);
    expect(r.ok).toBe(true);
    expect(store.files.size).toBe(keyBefore - 1);
  });

  it("deleting the trade removes its screenshot rows (cascade)", async () => {
    const r = await createTrade(ctx.db, alice, quick({ instrument: "CADJPY", netPnl: "1", clientRequestId: "req-att-000002" }));
    if (!r.ok) throw new Error("setup");
    await addAttachment(ctx.db, store, alice, r.trade.id, { kind: "after", displayName: "x", bytes: PNG });
    const del = await deleteTrade(ctx.db, alice, r.trade.id);
    expect(del.ok && del.storageKeys).toHaveLength(1);
    expect(await listAttachments(ctx.db, alice, r.trade.id)).toEqual([]);
  });
});

describe("reflections", () => {
  it("saves, reads and clears a daily reflection; an empty body removes it", async () => {
    await saveDailyReflection(ctx.db, alice, "2026-12-14", "Patient at the open. Stopped on time.");
    expect(await getDailyReflection(ctx.db, alice, "2026-12-14")).toBe("Patient at the open. Stopped on time.");
    expect(await getDailyReflection(ctx.db, bob, "2026-12-14")).toBeNull();
    await saveDailyReflection(ctx.db, alice, "2026-12-14", "   ");
    expect(await getDailyReflection(ctx.db, alice, "2026-12-14")).toBeNull();
  });

  it("refuses an impossible date and a body over 4000 characters", async () => {
    expect(await saveDailyReflection(ctx.db, alice, "2026-02-30", "x")).toMatchObject({ ok: false });
    expect(await saveDailyReflection(ctx.db, alice, "2026-12-14", "x".repeat(4001))).toMatchObject({ ok: false });
  });

  it("weekly reviews start on a Monday; monthly reviews start on the first", async () => {
    expect(mondayOf("2026-12-18")).toBe("2026-12-14");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
    expect(await saveWeeklyReview(ctx.db, alice, "2026-12-15", "x")).toMatchObject({ ok: false });
    await saveWeeklyReview(ctx.db, alice, "2026-12-14", "Calm week.");
    expect(await getWeeklyReview(ctx.db, alice, "2026-12-14")).toBe("Calm week.");
    expect(await saveMonthlyReview(ctx.db, alice, "2026-12-15", "x")).toMatchObject({ ok: false });
    await saveMonthlyReview(ctx.db, alice, "2026-12-01", "December went well.");
    expect(await getMonthlyReview(ctx.db, alice, "2026-12-01")).toBe("December went well.");
    expect(await getMonthlyReview(ctx.db, bob, "2026-12-01")).toBeNull();
  });
});

describe("export and import", () => {
  it("exports the owner's trades with the documented header, and never another user's", async () => {
    const csv = await exportTradesCsv(ctx.db, alice, aliceAccount);
    const parsed = parseCsv(csv).rows;
    expect(parsed[0][0]).toBe("trade_id");
    expect(parsed.length).toBeGreaterThan(5);
    const bobCsv = await exportTradesCsv(ctx.db, bob, aliceAccount);
    expect(parseCsv(bobCsv).rows).toHaveLength(1);
  });

  it("export then import of the same file creates nothing: every row is a duplicate", async () => {
    const csv = await exportTradesCsv(ctx.db, alice, aliceAccount);
    const rows = parseCsv(csv).rows;
    const headerIndex = Object.fromEntries(rows[0].map((h, i) => [h, i]));
    const mapping = {
      instrument: headerIndex.instrument,
      side: headerIndex.side,
      closedAt: headerIndex.closed_at_utc,
      netPnl: headerIndex.net_pnl,
    };
    const plan = await planImport(ctx.db, alice, { text: csv, fileName: "round-trip.csv", accountId: aliceAccount, timezone: "UTC", mapping });
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.counts.valid).toBe(0);
      expect(plan.counts.duplicate).toBe(rows.length - 1);
    }
  });

  it("validates each row, flags duplicates within the file, and commits only valid new rows", async () => {
    const text = [
      "Symbol,Side,Closed,Net P&L,Stop",
      "XAUUSD,buy,2026-12-22 10:00,50,1990",
      "XAUUSD,buy,2026-12-22 10:00,50,1990",
      "XAUUSD,sell,not a date,10,",
      "XAUUSD,sell,2026-12-22T12:00:00Z,-25,",
    ].join("\n");
    const mapping = { instrument: 0, side: 1, closedAt: 2, netPnl: 3, stopPrice: 4 };
    const p = { text, fileName: "broker-export.csv", accountId: aliceAccount, timezone: "UTC", mapping };
    const plan = await planImport(ctx.db, alice, p);
    if (!plan.ok) throw new Error(plan.message);
    expect(plan.counts).toEqual({ valid: 2, duplicate: 1, exact: 0, suspected: 1, error: 1 });
    expect(plan.rows[2]).toMatchObject({ status: "error" });

    const first = await commitImport(ctx.db, alice, p);
    expect(first.ok && first.inserted).toBe(2);
    expect(first.ok && first.skippedDuplicates).toBe(1);
    const second = await commitImport(ctx.db, alice, p);
    expect(second.ok && second.inserted).toBe(0);
    expect(second.ok && second.skippedDuplicates).toBe(3);
  });

  it("does not silently drop identical legitimate trades in one file: the repeat is listed as suspected and kept only on choice", async () => {
    const text = ["symbol,side,closed,net", "XAUUSD,buy,2026-12-23 09:00,40", "XAUUSD,buy,2026-12-23 09:00,40"].join("\n");
    const mapping = { instrument: 0, side: 1, closedAt: 2, netPnl: 3 };
    const p = { text, fileName: "two-fills.csv", accountId: aliceAccount, timezone: "UTC", mapping };
    const plan = await planImport(ctx.db, alice, p);
    if (!plan.ok) throw new Error(plan.message);
    expect(plan.rows[1]).toMatchObject({ status: "duplicate", kind: "suspected", line: 3 });

    const withoutChoice = await commitImport(ctx.db, alice, p);
    expect(withoutChoice.ok && withoutChoice.inserted).toBe(1);
    expect(withoutChoice.ok && withoutChoice.skippedDuplicates).toBe(1);
  });

  it("saves a chosen exact duplicate, and never saves an error row even if its line is requested", async () => {
    const text = ["symbol,side,closed,net", "XAUUSD,sell,2026-12-24 09:00,12", "XAUUSD,sell,2026-12-24 09:00,12", "XAUUSD,sell,not-a-date,5"].join("\n");
    const mapping = { instrument: 0, side: 1, closedAt: 2, netPnl: 3 };
    const p = { text, fileName: "chosen.csv", accountId: aliceAccount, timezone: "UTC", mapping };
    const first = await commitImport(ctx.db, alice, p);
    expect(first.ok && first.inserted).toBe(1);

    // Line 3 is the in-file repeat, now an exact match of the saved trade. Line 4 is an error row.
    const again = await commitImport(ctx.db, alice, p, [3, 4]);
    expect(again.ok && again.inserted).toBe(1);
    expect(again.ok && again.keptDuplicates).toBe(1);
    expect(again.ok && again.errors).toBe(1);
  });

  it("refuses a file missing a required mapping, and a file over the row limit", async () => {
    const bad = await planImport(ctx.db, alice, { text: "a,b\n1,2", fileName: "x.csv", accountId: aliceAccount, timezone: "UTC", mapping: { instrument: 0 } });
    expect(bad.ok).toBe(false);
    const many = ["symbol,side,closed,net", ...Array.from({ length: 1001 }, (_, i) => `XAUUSD,buy,2026-12-01 10:00,${i + 1}`)].join("\n");
    const tooMany = await planImport(ctx.db, alice, { text: many, fileName: "x.csv", accountId: aliceAccount, timezone: "UTC", mapping: { instrument: 0, side: 1, closedAt: 2, netPnl: 3 } });
    expect(tooMany.ok).toBe(false);
  });

  it("refuses another user's account as an import target", async () => {
    const r = await planImport(ctx.db, alice, { text: "symbol,side,closed,net\nX,buy,2026-12-01 10:00,1", fileName: "x.csv", accountId: bobAccount, timezone: "UTC", mapping: { instrument: 0, side: 1, closedAt: 2, netPnl: 3 } });
    expect(r.ok).toBe(false);
  });

  it("lists the owner's closed trades for analytics, in closing order", async () => {
    const trades = await closedTradesForAccount(ctx.db, alice, aliceAccount);
    const times = trades.map((t) => t.closedAt.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(await closedTradesForAccount(ctx.db, bob, aliceAccount)).toEqual([]);
  });
});

describe("timezone preference", () => {
  it("choosing a timezone marks it manual; following the browser clears the mark", async () => {
    await updatePreferences(ctx.db, alice, { timezone: "Europe/London" });
    expect((await getPreferences(ctx.db, alice)).prefs.timezoneManual).toBe(true);
    await updatePreferences(ctx.db, alice, { timezoneManual: false });
    const p = (await getPreferences(ctx.db, alice)).prefs;
    expect(p.timezoneManual).toBe(false);
    expect(p.timezone).toBe("Europe/London");
  });
});

describe("account deletion and stored files", () => {
  it("removes only the owner's stored image files", async () => {
    const own = new MemoryAttachmentStore();
    const t = await createTrade(ctx.db, alice, quick({ clientRequestId: "req-purge-alice-01", netPnl: "5" }));
    const u = await createTrade(ctx.db, bob, { ...quick({ accountId: bobAccount, clientRequestId: "req-purge-bob-0001" }), netPnl: "5" });
    if (!t.ok || !u.ok) throw new Error("setup failed");
    const a = await addAttachment(ctx.db, own, alice, t.trade.id, { kind: "before", displayName: "a.png", bytes: PNG });
    const b = await addAttachment(ctx.db, own, bob, u.trade.id, { kind: "before", displayName: "b.png", bytes: PNG });
    if (!a.ok || !b.ok) throw new Error("attachment setup failed");
    // This store holds only the two files written here. Earlier tests' rows point at other stores, so they are counted in
    // the database but have no file here.
    expect(own.files.size).toBe(2);

    const removed = await purgeUserAttachments(ctx.db, own, alice);
    expect(removed).toBeGreaterThanOrEqual(1);
    expect(own.files.size).toBe(1);
    expect([...own.files.keys()].some((k) => k.startsWith(`${alice}/`))).toBe(false);
    expect([...own.files.keys()].some((k) => k.startsWith(`${bob}/`))).toBe(true);
  });

  it("stops the account deletion, and keeps the account, when the file purge fails", async () => {
    const [u] = await ctx.db.insert(s.users).values({ email: "carol@example.com", passwordHash: await hashPassword("correct horse battery 1") }).returning();
    const result = deleteUserAccount(ctx.db, {
      userId: u.id,
      password: "correct horse battery 1",
      beforeDelete: async () => {
        throw new Error("storage unavailable");
      },
    });
    await expect(result).rejects.toThrow("storage unavailable");
    const [still] = await ctx.db.select().from(s.users).where(eq(s.users.id, u.id));
    expect(still?.id).toBe(u.id);
  });
});
