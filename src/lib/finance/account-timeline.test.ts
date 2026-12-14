import { describe, expect, it } from "vitest";
import { buildAccountTimeline } from "./account-timeline";

// Hand-derived reference. Starting balance 1000.
// 12-01: trade +200            -> balance 1200 (performance peak 1200)
// 12-02: deposit 500           -> balance 1700 (not performance)
// 12-03: trade -300            -> balance 1400
// 12-04: withdrawal 100        -> balance 1300
const trades = [
  { id: "t1", closedAt: "2026-12-01T10:00:00Z", netPnl: "200" },
  { id: "t2", closedAt: "2026-12-03T10:00:00Z", netPnl: "-300" },
];
const flows = [
  { id: "c1", occurredAt: "2026-12-02T10:00:00Z", kind: "deposit" as const, amount: "500" },
  { id: "c2", occurredAt: "2026-12-04T10:00:00Z", kind: "withdrawal" as const, amount: "100" },
];

describe("buildAccountTimeline", () => {
  const tl = buildAccountTimeline("1000", trades, flows);

  it("tracks the real balance including deposits and withdrawals", () => {
    expect(tl.points.map((p) => p.balance.toNumber())).toEqual([1200, 1700, 1400, 1300]);
    expect(tl.endingBalance?.toNumber()).toBe(1300);
  });

  it("measures drawdown from trade P&L only, so the deposit does not change it", () => {
    // Performance: 1000 -> 1200 -> 900. Decline 300 from 1200 = 25%.
    // Counting the deposit would instead give 1700 -> 1400: 300 from 1700 = 17.6%, which is wrong.
    expect(tl.drawdown.amount.toNumber()).toBe(300);
    expect(tl.drawdown.percent?.toNumber()).toBe(25);
  });

  it("reports records it could not use, with reasons, instead of dropping them silently", () => {
    const bad = buildAccountTimeline("1000", [
      { id: "x1", closedAt: "not a date", netPnl: "10" },
      { id: "x2", closedAt: "2026-12-01T10:00:00Z", netPnl: null },
    ], [{ id: "x3", occurredAt: "2026-12-01T10:00:00Z", kind: "deposit", amount: "-5" }]);
    expect(bad.excluded).toEqual([
      { id: "x1", reason: "invalid_date" },
      { id: "x2", reason: "missing_amount" },
      { id: "x3", reason: "missing_amount" },
    ]);
    expect(bad.points).toHaveLength(0);
  });

  it("returns no balance when the starting balance is invalid, rather than zero", () => {
    const none = buildAccountTimeline("", trades, []);
    expect(none.startingBalance).toBeNull();
    expect(none.endingBalance).toBeNull();
  });

  it("orders same-instant events deterministically by id", () => {
    const same = buildAccountTimeline("100", [
      { id: "b", closedAt: "2026-12-01T10:00:00Z", netPnl: "10" },
      { id: "a", closedAt: "2026-12-01T10:00:00Z", netPnl: "20" },
    ]);
    expect(same.points.map((p) => p.id)).toEqual(["a", "b"]);
    expect(same.endingBalance?.toNumber()).toBe(130);
  });
});
