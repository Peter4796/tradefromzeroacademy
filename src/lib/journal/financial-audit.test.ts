/**
 * Independent financial audit of the journal engine (P5). Expected values were derived by hand from the definitions
 * in docs/FINANCIAL_CALCULATIONS.md. Derivations are shown beside each assertion. Money is compared as exact decimals.
 */
import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { dashboardStats, calendarMonth, sessionBreakdown, type JournalTrade } from "./stats";
import { resolveNet } from "./trade-input";

const FLAGS = { fomo: null, revengeTrading: null, overtrading: null, prematureExit: null, movedStop: null, riskViolation: null };
/** Each trade closes one hour after the previous one, so no two closes share an instant. */
function series(nets: { net: string; risk?: string | null; session?: string | null }[]): JournalTrade[] {
  const base = Date.UTC(2026, 2, 1, 0, 0);
  return nets.map((x, i) => ({
    id: `trade-${String(i + 1).padStart(3, "0")}`,
    instrument: "XAUUSD",
    direction: "long",
    closedAt: new Date(base + i * 3600_000),
    netPnl: x.net,
    initialRisk: x.risk ?? null,
    session: x.session ?? null,
    strategyName: null,
    planFollowed: null,
    emotionalState: null,
    flags: FLAGS,
  }));
}
/** Exact decimal equality; `expected` is a string so no binary float is involved. */
function eq(actual: Decimal | string | number | null | undefined, expected: string | null) {
  if (expected === null) {
    expect(actual === null || actual === undefined).toBe(true);
    return;
  }
  expect(actual === null || actual === undefined).toBe(false);
  expect(new Decimal(String(actual)).equals(new Decimal(expected)), `${String(actual)} != ${expected}`).toBe(true);
}

describe("winning, losing and breakeven mix", () => {
  // Net: +100, -40, 0, +60, -20. Total 100. Wins 2, losses 2, breakeven 1.
  // Win rate 2/5 = 0.4. Gross profit 160, gross loss 60, profit factor 160/60 = 8/3.
  // Expectancy 100/5 = 20. Average win 160/2 = 80. Average loss -60/2 = -30.
  const s = dashboardStats({ trades: series([{ net: "100" }, { net: "-40" }, { net: "0" }, { net: "60" }, { net: "-20" }]), startingBalance: "1000" }).summary;
  it("counts wins, losses and breakevens separately", () => {
    expect([s.totalTrades, s.wins, s.losses, s.breakevens]).toEqual([5, 2, 2, 1]);
  });
  it("net P&L, win rate, profit factor and expectancy", () => {
    eq(s.netPnl, "100");
    eq(s.winRate, "0.4");
    expect(s.profitFactor!.toDecimalPlaces(6).toString()).toBe("2.666667");
    eq(s.monetaryExpectancy, "20");
  });
  it("average win and loss; largest win and loss", () => {
    eq(s.averageWin, "80");
    eq(s.averageLoss, "-30");
    eq(s.largestWin, "100");
    eq(s.largestLoss, "-40");
  });
  it("monetary drawdown is 40, from the peak of 100 down to 60", () => {
    eq(dashboardStats({ trades: series([{ net: "100" }, { net: "-40" }, { net: "0" }, { net: "60" }, { net: "-20" }]), startingBalance: "1000" }).drawdown!.amount, "40");
  });
});

describe("percentage drawdown is measured on the balance, including the starting balance", () => {
  // Start 1000. Balance: 1100, 1060, 1060, 1120, 1100. Peak 1100 then trough 1060: fall 40, 40/1100 = 3.6364%.
  // Later peak 1120 to 1100 is 20/1120 = 1.79%, smaller, so the maximum is 3.6364%.
  const r = dashboardStats({ trades: series([{ net: "100" }, { net: "-40" }, { net: "0" }, { net: "60" }, { net: "-20" }]), startingBalance: "1000" });
  it("maximum percentage is 40 / 1100", () => {
    expect(r.drawdown!.percent!.toDecimalPlaces(4).toString()).toBe("3.6364");
  });
  it("is unknown without a starting balance", () => {
    expect(dashboardStats({ trades: series([{ net: "-5" }]), startingBalance: null }).drawdown).toBeNull();
  });
});

describe("accounts with no trades, or one-sided results", () => {
  it("an empty account: no rates, no expectancy, no curve; net is zero", () => {
    const r = dashboardStats({ trades: [], startingBalance: "500" });
    expect(r.summary.totalTrades).toBe(0);
    expect(r.summary.winRate).toBeNull();
    expect(r.summary.profitFactor).toBeNull();
    expect(r.summary.monetaryExpectancy).toBeNull();
    expect(r.summary.averageWin).toBeNull();
    expect(r.summary.averageLoss).toBeNull();
    expect(r.curve).toEqual([]);
    eq(r.summary.netPnl, "0");
  });
  it("only winners: profit factor is unknown (no losses), not infinite", () => {
    const r = dashboardStats({ trades: series([{ net: "10" }, { net: "20" }]), startingBalance: null }).summary;
    eq(r.winRate, "1");
    expect(r.profitFactor).toBeNull();
    expect(r.averageLoss).toBeNull();
  });
  it("only losers: win rate is a known zero, profit factor is zero", () => {
    const r = dashboardStats({ trades: series([{ net: "-10" }, { net: "-5" }]), startingBalance: null }).summary;
    eq(r.winRate, "0");
    eq(r.profitFactor, "0");
    expect(r.averageWin).toBeNull();
  });
  it("only breakevens: win rate 0, no profit factor, no average win or loss", () => {
    const r = dashboardStats({ trades: series([{ net: "0" }, { net: "0" }]), startingBalance: null }).summary;
    expect(r.breakevens).toBe(2);
    eq(r.winRate, "0");
    expect(r.profitFactor).toBeNull();
  });
});

describe("R-multiples only where risk is known", () => {
  // Risk 50: +100 gives R = 2. Risk 50: -40 gives R = -0.8. The trade without risk is excluded.
  // Average R = (2 + (-0.8)) / 2 = 0.6.
  const r = dashboardStats({ trades: series([{ net: "100", risk: "50" }, { net: "-40", risk: "50" }, { net: "-10" }]), startingBalance: null }).summary;
  it("averages only trades with a recorded risk", () => {
    expect(r.rEligibleTrades).toBe(2);
    eq(r.averageR, "0.6");
  });
  it("average R is unknown when no trade has risk", () => {
    const none = dashboardStats({ trades: series([{ net: "10" }, { net: "-5" }]), startingBalance: null }).summary;
    expect(none.rEligibleTrades).toBe(0);
    expect(none.averageR).toBeNull();
  });
});

describe("deposits and withdrawals never count as trading profit", () => {
  // Start 1000. Deposit 500. Trade +100. Withdrawal 200. Balance = 1000 + 500 + 100 - 200 = 1400.
  // Trading curve, closed trades only, stays at 100.
  const r = dashboardStats({
    trades: series([{ net: "100" }]),
    startingBalance: "1000",
    cashFlows: [
      { id: "d", occurredAt: "2026-03-01T00:00:00Z", kind: "deposit", amount: "500" },
      { id: "w", occurredAt: "2026-03-05T00:00:00Z", kind: "withdrawal", amount: "200" },
    ],
  });
  it("net P&L and the curve exclude cash flows", () => {
    eq(r.summary.netPnl, "100");
    eq(r.curve.at(-1)!.cumulative, "100");
  });
  it("the account balance includes them", () => {
    eq(r.timeline!.points.at(-1)!.balance, "1400");
  });
});

describe("negative balances are shown, not clamped", () => {
  it("start 100, a loss of 150 gives balance -50 and drawdown 150", () => {
    const r = dashboardStats({ trades: series([{ net: "-150" }]), startingBalance: "100" });
    eq(r.timeline!.points.at(-1)!.balance, "-50");
    eq(r.drawdown!.amount, "150");
  });
});

describe("costs: computed and entered net", () => {
  it("computed net = gross - commission - fees + swap (swap signed): 100 - 5 - 1 - 2 = 92", () => {
    const r = resolveNet({ net: null, gross: "100", commission: "5", swap: "-2", fees: "1" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      eq(r.net, "92");
      expect(r.source).toBe("computed");
    }
  });
  it("an entered net is stored as typed: entered 90 with costs present stays 90, never 84", () => {
    const r = resolveNet({ net: "90", gross: "100", commission: "5", swap: "0", fees: "1" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      eq(r.net, "90");
      expect(r.source).toBe("entered");
    }
  });
});

describe("decimal precision", () => {
  it("0.1 + 0.2 is exactly 0.3 (no binary-float drift)", () => {
    eq(dashboardStats({ trades: series([{ net: "0.1" }, { net: "0.2" }]), startingBalance: null }).summary.netPnl, "0.3");
  });
  it("one win in three: win rate 1/3, shown to four places as 0.3333", () => {
    const wr = dashboardStats({ trades: series([{ net: "1" }, { net: "-1" }, { net: "-1" }]), startingBalance: null }).summary.winRate!;
    expect(wr.toDecimalPlaces(4).toString()).toBe("0.3333");
  });
});

describe("timezone boundaries on the calendar", () => {
  // 2026-02-28 23:30 UTC is 2026-03-01 08:30 in Tokyo (UTC+9), so it belongs to 1 March there.
  const trade: JournalTrade[] = [{ ...series([{ net: "25" }])[0], closedAt: new Date("2026-02-28T23:30:00Z") }];
  it("in Tokyo the trade falls on 1 March", () => {
    const m = calendarMonth(trade, "Asia/Tokyo", 2026, 3);
    const day = m.weeks.flatMap((w) => w.days).find((x) => x.date === "2026-03-01")!;
    expect(day.trades).toBe(1);
    eq(day.net, "25");
  });
  it("in UTC the same trade is on 28 February, outside March's totals", () => {
    const m = calendarMonth(trade, "UTC", 2026, 3);
    expect(m.trades).toBe(0);
    eq(m.net, "0");
  });
});

describe("streaks", () => {
  it("W W L L L W gives longest win 2 and longest loss 3", () => {
    const r = dashboardStats({ trades: series([{ net: "1" }, { net: "2" }, { net: "-1" }, { net: "-2" }, { net: "-3" }, { net: "4" }]), startingBalance: null }).summary;
    expect(r.longestWinStreak).toBe(2);
    expect(r.longestLossStreak).toBe(3);
  });
});

describe("path dependence is deterministic", () => {
  it("the same trades in any input order give the same drawdown and streaks", () => {
    const trades = series([{ net: "100" }, { net: "-40" }, { net: "0" }, { net: "60" }, { net: "-20" }]);
    const forward = dashboardStats({ trades, startingBalance: "1000" });
    const reversed = dashboardStats({ trades: [...trades].reverse(), startingBalance: "1000" });
    eq(reversed.drawdown!.amount, forward.drawdown!.amount.toString());
    expect(reversed.summary.longestLossStreak).toBe(forward.summary.longestLossStreak);
  });
});

describe("small samples are flagged", () => {
  const trades = (count: number): JournalTrade[] => series(Array.from({ length: count }, () => ({ net: "1", session: "london" })));
  it("29 trades in a group is a small sample; 30 is not", () => {
    expect(sessionBreakdown(trades(29))[0].smallSample).toBe(true);
    expect(sessionBreakdown(trades(30))[0].smallSample).toBe(false);
  });
});
