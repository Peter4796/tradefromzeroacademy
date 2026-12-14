import { describe, expect, it } from "vitest";
import { buildJournalAnalytics } from "./analytics";
import { DEMO_ACCOUNT, DEMO_TRADES, type DemoTrade } from "./demo-data";

const base: DemoTrade = {
  id: "t",
  instrument: "XAUUSD",
  direction: "long",
  netPnl: "0",
  initialRisk: "100",
  closedAt: "2026-12-01T10:00:00Z",
  rule: "followed",
  strategy: "Trend pullback",
};

describe("buildJournalAnalytics on the sample account (hand-checked)", () => {
  const a = buildJournalAnalytics(DEMO_TRADES, DEMO_ACCOUNT.startingBalance);

  it("sums the 16 sample trades to +465 and a realized balance of 10,465", () => {
    expect(a.summary.totalTrades).toBe(16);
    expect(a.summary.netPnl.toNumber()).toBe(465);
    expect(a.realizedBalance.toNumber()).toBe(10465);
  });
  it("builds a balance curve with a start point and one point per trade", () => {
    expect(a.curve).toHaveLength(17);
    expect(a.curve[0].balance).toBe(10000);
    expect(a.curve.at(-1)?.balance).toBe(10465);
  });
  it("places the calendar in the month of the latest trade", () => {
    expect(a.calendarMonth).toEqual({ year: 2026, month: 11 });
  });
  it("aggregates daily P&L for the calendar", () => {
    // 2026-12-01: +240 and -95 = +145
    expect(a.byDay.get("2026-12-01")?.toNumber()).toBe(145);
  });
  it("counts only assessed trades for plan adherence (15 of 16)", () => {
    expect(a.assessedTrades).toBe(15);
    const followed = a.adherence.find((r) => r.key === "followed");
    expect(followed?.trades).toBe(9); // d01 d02 d04 d06 d08 d11 d13 d14 d16
  });
  it("reports risk exposure against the starting balance", () => {
    // Largest known risk is the 150 NAS100 trades: 150 / 10000 = 1.5%
    expect(a.risk.largestRiskPercent?.toNumber()).toBe(1.5);
    expect(a.risk.unknownRiskTrades).toBe(1);
  });
  it("groups by strategy and instrument", () => {
    expect(a.strategies.reduce((n, r) => n + r.trades, 0)).toBe(16);
    expect(a.instruments.reduce((n, r) => n + r.trades, 0)).toBe(16);
  });
});

describe("buildJournalAnalytics edge cases", () => {
  it("handles an empty journal without dividing by zero", () => {
    const a = buildJournalAnalytics([], "10000");
    expect(a.realizedBalance.toNumber()).toBe(10000);
    expect(a.calendarMonth).toBeNull();
    expect(a.adherenceRate).toBeNull();
    expect(a.risk.averageRiskPercent).toBeNull();
    expect(a.summary.winRate).toBeNull();
  });
  it("sorts trades by close time regardless of input order", () => {
    const trades = [
      { ...base, id: "late", closedAt: "2026-12-05T10:00:00Z", netPnl: "-300" },
      { ...base, id: "early", closedAt: "2026-12-01T10:00:00Z", netPnl: "-100" },
    ];
    const a = buildJournalAnalytics(trades, "1000");
    // Start 1000 -> early -100 -> 900 -> late -300 -> 600. Max drawdown 400 from the start.
    expect(a.curve.map((p) => p.balance)).toEqual([1000, 900, 600]);
    expect(a.drawdown.amount.toNumber()).toBe(400);
  });
  it("excludes not-assessed trades from plan adherence and keeps them in totals", () => {
    const trades = [{ ...base, rule: "not_assessed" as const, netPnl: "50" }];
    const a = buildJournalAnalytics(trades, "1000");
    expect(a.adherence).toHaveLength(0);
    expect(a.summary.totalTrades).toBe(1);
  });
});
