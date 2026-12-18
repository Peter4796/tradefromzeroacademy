import { describe, expect, it } from "vitest";
import { adherenceBreakdown, breakdown, calendarMonth, dashboardStats, flagBreakdown, sessionBreakdown, weekdayBreakdown, type JournalTrade } from "./stats";
import type { FlagKey } from "./trade-input";

const NO_FLAGS = { fomo: null, revengeTrading: null, overtrading: null, prematureExit: null, movedStop: null, riskViolation: null } as Record<FlagKey, boolean | null>;

function trade(id: string, closedAt: string, netPnl: string, extra: Partial<JournalTrade> = {}): JournalTrade {
  return { id, instrument: "XAUUSD", direction: "long", closedAt: new Date(closedAt), netPnl, initialRisk: null, session: null, strategyName: null, planFollowed: null, emotionalState: null, flags: { ...NO_FLAGS }, ...extra };
}

/*
 * Hand-derived reference set (USD). Closing times in UTC.
 *   A  Mon 14 Dec 10:00  +100  risk 50    london     plan followed
 *   B  Mon 14 Dec 15:00   -50  risk 50    new york   plan not followed
 *   C  Tue 15 Dec 09:00  +200  risk 100   london     plan followed
 *   D  Tue 15 Dec 12:00  -100  risk 100   new york   plan not recorded
 *   E  Wed 16 Dec 08:00     0  risk unknown london   plan followed (breakeven)
 * Totals: net +150. Wins 2, losses 2, breakevens 1 of 5. Win rate 0.4. Gross profit 300, gross loss 150.
 * Profit factor 2. Expectancy 150 / 5 = 30. Average win 150, average loss -75. Largest win 200, largest loss -100.
 * Longest win streak 1, longest loss streak 1 (the breakeven resets both). R: 2, -1, 2, -1, unknown: average 0.5 over 4.
 */
const REF = [
  trade("A", "2026-12-14T10:00:00Z", "100", { initialRisk: "50", session: "london", planFollowed: true }),
  trade("B", "2026-12-14T15:00:00Z", "-50", { initialRisk: "50", session: "new_york", planFollowed: false }),
  trade("C", "2026-12-15T09:00:00Z", "200", { initialRisk: "100", session: "london", planFollowed: true }),
  trade("D", "2026-12-15T12:00:00Z", "-100", { initialRisk: "100", session: "new_york", planFollowed: null }),
  trade("E", "2026-12-16T08:00:00Z", "0", { session: "london", planFollowed: true }),
];

describe("dashboard summary (hand-derived reference set)", () => {
  const s = dashboardStats({ trades: REF, startingBalance: null }).summary;

  it("totals, counts and outcomes", () => {
    expect(s.netPnl.toFixed(0)).toBe("150");
    expect([s.totalTrades, s.wins, s.losses, s.breakevens]).toEqual([5, 2, 2, 1]);
  });

  it("win rate, profit factor and expectancy", () => {
    expect(s.winRate?.toString()).toBe("0.4");
    expect(s.profitFactor?.toString()).toBe("2");
    expect(s.monetaryExpectancy?.toString()).toBe("30");
  });

  it("average win, average loss, largest win and loss", () => {
    expect(s.averageWin?.toString()).toBe("150");
    expect(s.averageLoss?.toString()).toBe("-75");
    expect(s.largestWin?.toString()).toBe("200");
    expect(s.largestLoss?.toString()).toBe("-100");
  });

  it("streaks, with a breakeven ending both", () => {
    expect([s.longestWinStreak, s.longestLossStreak]).toEqual([1, 1]);
  });

  it("R-multiples only where risk is known: average over four trades", () => {
    expect(s.rEligibleTrades).toBe(4);
    expect(s.averageR?.toString()).toBe("0.5");
  });

  it("cumulative curve follows closing order", () => {
    const d = dashboardStats({ trades: REF, startingBalance: null });
    expect(d.curve.map((p) => p.cumulative)).toEqual(["100.0000", "50.0000", "250.0000", "150.0000", "150.0000"]);
  });
});

describe("closed-trade drawdown (starting balance 1000)", () => {
  it("balance path 1100, 1050, 1250, 1150: largest amount 100, largest percentage 8%", () => {
    const d = dashboardStats({ trades: REF, startingBalance: "1000" });
    expect(d.drawdown?.amount.toString()).toBe("100");
    expect(d.drawdown?.percent?.toFixed(2)).toBe("8.00");
  });

  it("is null, not zero, when no starting balance is recorded", () => {
    expect(dashboardStats({ trades: REF, startingBalance: null }).drawdown).toBeNull();
  });
});

describe("account balance with cash flows", () => {
  it("deposits and withdrawals move the balance but not trading performance", () => {
    const flows = [{ id: "f1", occurredAt: "2026-12-15T00:00:00Z", kind: "deposit" as const, amount: "500" }];
    const d = dashboardStats({ trades: REF, startingBalance: "1000", cashFlows: flows });
    expect(d.timeline?.endingBalance?.toFixed(2)).toBe("1650.00");
    // Trading drawdown is unchanged by the deposit.
    expect(d.drawdown?.amount.toString()).toBe("100");
  });
});

describe("empty and single-trade accounts", () => {
  it("empty account: every ratio is null, never zero", () => {
    const s = dashboardStats({ trades: [], startingBalance: "1000" }).summary;
    expect(s.totalTrades).toBe(0);
    expect(s.winRate).toBeNull();
    expect(s.profitFactor).toBeNull();
    expect(s.monetaryExpectancy).toBeNull();
    expect(s.averageR).toBeNull();
  });

  it("only winners: profit factor is unknown (no losses), not infinite", () => {
    const s = dashboardStats({ trades: [trade("W", "2026-12-01T10:00:00Z", "10")], startingBalance: null }).summary;
    expect(s.profitFactor).toBeNull();
    expect(s.winRate?.toString()).toBe("1");
  });

  it("only breakevens: win rate 0 and no losses", () => {
    const s = dashboardStats({ trades: [trade("Z", "2026-12-01T10:00:00Z", "0")], startingBalance: null }).summary;
    expect(s.winRate?.toString()).toBe("0");
    expect(s.averageWin).toBeNull();
    expect(s.averageLoss).toBeNull();
  });
});

describe("breakdowns show sample size and keep unrecorded separate", () => {
  it("sessions: london 3 trades net +300; new york 2 trades net -150", () => {
    const rows = sessionBreakdown(REF);
    const london = rows.find((r) => r.key === "london");
    const ny = rows.find((r) => r.key === "new_york");
    expect(london?.summary.totalTrades).toBe(3);
    expect(london?.summary.netPnl.toFixed(0)).toBe("300");
    expect(ny?.summary.netPnl.toFixed(0)).toBe("-150");
  });

  it("every small group is marked as a small sample", () => {
    expect(sessionBreakdown(REF).every((r) => r.smallSample)).toBe(true);
  });

  it("a trade with no session forms its own not-recorded row, not a category", () => {
    const rows = breakdown([...REF, trade("X", "2026-12-17T10:00:00Z", "5")], (t) => t.session);
    expect(rows.some((r) => r.key === null)).toBe(true);
  });

  it("plan adherence: followed 3 trades net +300; not followed 1 trade net -50; not assessed 1 trade", () => {
    const rows = adherenceBreakdown(REF);
    expect(rows.find((r) => r.key === "Followed")?.summary.netPnl.toFixed(0)).toBe("300");
    expect(rows.find((r) => r.key === "Not followed")?.summary.netPnl.toFixed(0)).toBe("-50");
    expect(rows.find((r) => r.key === null)?.summary.totalTrades).toBe(1);
  });

  it("weekday: Monday 2 trades net +50; Tuesday 2 trades net +100; Wednesday 1 trade net 0", () => {
    const rows = weekdayBreakdown(REF, "UTC");
    expect(rows.find((r) => r.key === "Monday")?.summary.netPnl.toFixed(0)).toBe("50");
    expect(rows.find((r) => r.key === "Tuesday")?.summary.netPnl.toFixed(0)).toBe("100");
    expect(rows.find((r) => r.key === "Wednesday")?.summary.totalTrades).toBe(1);
  });

  it("weekday uses the display timezone: 01:00 UTC Tuesday is still Monday evening in New York", () => {
    const late = trade("L", "2026-12-15T01:00:00Z", "10");
    expect(weekdayBreakdown([late], "America/New_York")[0].key).toBe("Monday");
    expect(weekdayBreakdown([late], "UTC")[0].key).toBe("Tuesday");
  });
});

describe("behavioural flags are tri-state", () => {
  it("counts yes, no and not recorded separately", () => {
    const flagged = [
      trade("F1", "2026-12-14T10:00:00Z", "-40", { flags: { ...NO_FLAGS, fomo: true } }),
      trade("F2", "2026-12-14T11:00:00Z", "60", { flags: { ...NO_FLAGS, fomo: false } }),
      trade("F3", "2026-12-14T12:00:00Z", "10"),
    ];
    const rows = flagBreakdown(flagged, "fomo");
    expect(rows.map((r) => [r.state, r.summary.totalTrades, r.summary.netPnl.toFixed(0)])).toEqual([
      ["yes", 1, "-40"],
      ["no", 1, "60"],
      ["not_recorded", 1, "10"],
    ]);
  });
});

describe("calendar month (December 2026, Monday first)", () => {
  const cal = calendarMonth(REF, "UTC", 2026, 12);

  it("monthly totals, trades and day outcomes", () => {
    expect(cal.net).toBe("150.0000");
    expect(cal.trades).toBe(5);
    expect([cal.profitableDays, cal.losingDays, cal.breakevenDays]).toEqual([2, 0, 1]);
  });

  it("daily net for the trading days", () => {
    const all = cal.weeks.flatMap((w) => w.days);
    expect(all.find((d) => d.date === "2026-12-14")?.net).toBe("50.0000");
    expect(all.find((d) => d.date === "2026-12-15")?.net).toBe("100.0000");
    expect(all.find((d) => d.date === "2026-12-16")?.breakevens).toBe(1);
  });

  it("first week starts on a Monday and includes only the month's days in its total", () => {
    expect(cal.weeks[0].days[0].date).toBe("2026-11-30");
    expect(cal.weeks[0].days[0].inMonth).toBe(false);
    expect(cal.weeks[2].net).toBe("150.0000");
    expect(cal.weeks[2].trades).toBe(5);
  });

  it("losing day and profitable day are counted once each", () => {
    const losing = calendarMonth([trade("Q", "2026-12-03T10:00:00Z", "-5")], "UTC", 2026, 12);
    expect([losing.profitableDays, losing.losingDays]).toEqual([0, 1]);
  });
});
