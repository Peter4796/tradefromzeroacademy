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

describe("buildJournalAnalytics: timezone, cash flows, exclusions and risk basis", () => {
  const t = (over: Partial<DemoTrade>): DemoTrade => ({ ...base, ...over });

  it("groups trades by calendar day in the chosen timezone", () => {
    // 2026-12-02T03:00Z is 12-01 22:00 in New York, so it belongs to the 1st there.
    const trade = t({ id: "late", netPnl: "50", closedAt: "2026-12-02T03:00:00Z" });
    const utc = buildJournalAnalytics([trade], "1000");
    const ny = buildJournalAnalytics([trade], "1000", { timeZone: "America/New_York" });
    expect(utc.byDay.get("2026-12-02")?.toNumber()).toBe(50);
    expect(ny.byDay.get("2026-12-01")?.toNumber()).toBe(50);
    expect(ny.byDay.has("2026-12-02")).toBe(false);
    expect(ny.calendarMonth).toEqual({ year: 2026, month: 11 });
  });

  it("falls back to UTC and reports it when the timezone is unknown", () => {
    const a = buildJournalAnalytics([t({ netPnl: "10" })], "1000", { timeZone: "Mars/Olympus" });
    expect(a.timeZone).toBe("UTC");
  });

  it("includes deposits and withdrawals in the account balance but not in performance", () => {
    // Trades +200 and -50 (net +150). Deposit 1000, withdrawal 300. Start 1000.
    // Account balance: 1000 + 150 + 1000 - 300 = 1850. Performance net: +150.
    const a = buildJournalAnalytics(
      [t({ id: "a", netPnl: "200", closedAt: "2026-12-01T10:00:00Z" }), t({ id: "b", netPnl: "-50", closedAt: "2026-12-02T10:00:00Z" })],
      "1000",
      {
        cashflows: [
          { id: "d", occurredAt: "2026-12-01T12:00:00Z", kind: "deposit", amount: "1000" },
          { id: "w", occurredAt: "2026-12-03T12:00:00Z", kind: "withdrawal", amount: "300" },
        ],
      },
    );
    expect(a.summary.netPnl.toNumber()).toBe(150);
    expect(a.realizedBalance.toNumber()).toBe(1150);
    expect(a.accountBalance?.toNumber()).toBe(1850);
  });

  it("excludes and reports trades with invalid dates or missing P&L", () => {
    const a = buildJournalAnalytics(
      [t({ id: "ok", netPnl: "100" }), t({ id: "badDate", closedAt: "2026-12-01", netPnl: "100" }), t({ id: "noPnl", netPnl: "" })],
      "1000",
    );
    expect(a.summary.totalTrades).toBe(1);
    expect(a.excluded.map((e) => [e.id, e.reason])).toEqual([
      ["badDate", "invalid_date"],
      ["noPnl", "missing_amount"],
    ]);
  });

  it("labels risk percentages as normalised to the starting balance", () => {
    const a = buildJournalAnalytics([t({ initialRisk: "100" })], "10000");
    expect(a.risk.basis).toBe("starting_balance");
    expect(a.risk.averageRiskPercent?.toNumber()).toBe(1);
  });

  it("returns no drawdown percentage for an invalid starting balance", () => {
    const a = buildJournalAnalytics([t({ netPnl: "-10" })], "");
    expect(a.drawdown.percent).toBeNull();
    expect(a.startingBalance).toBeNull();
  });
});
