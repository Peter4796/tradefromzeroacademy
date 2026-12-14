import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import {
  classifyOutcome,
  maxRealizedDrawdown,
  parseMoney,
  rMultiple,
  riskPercent,
  summarizeClosedTrades,
} from "./trade-metrics";

// Reference example, derived by hand:
// Net P&L: +100, -50, +200, -100, 0
// Initial risk: 50, 50, 100, 100, unknown
const reference = [
  { netPnl: 100, initialRisk: 50 },
  { netPnl: -50, initialRisk: 50 },
  { netPnl: 200, initialRisk: 100 },
  { netPnl: -100, initialRisk: 100 },
  { netPnl: 0, initialRisk: null },
];

describe("parseMoney", () => {
  it("accepts numbers and numeric strings", () => {
    expect(parseMoney("12.50")?.toString()).toBe("12.5");
    expect(parseMoney(-3)?.toNumber()).toBe(-3);
  });
  it("rejects empty, non-numeric and non-finite input", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("   ")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
    expect(parseMoney(Infinity)).toBeNull();
    expect(parseMoney(null)).toBeNull();
    expect(parseMoney(undefined)).toBeNull();
  });
  it("preserves decimal precision that binary floats would lose", () => {
    const sum = parseMoney("0.1")!.plus(parseMoney("0.2")!);
    expect(sum.toString()).toBe("0.3");
  });
});

describe("classifyOutcome", () => {
  it("classifies by sign, with zero as breakeven", () => {
    expect(classifyOutcome(0.01)).toBe("win");
    expect(classifyOutcome(-0.01)).toBe("loss");
    expect(classifyOutcome(0)).toBe("breakeven");
    expect(classifyOutcome("-0.00")).toBe("breakeven");
  });
});

describe("rMultiple", () => {
  it("divides net P&L by initial risk", () => {
    expect(rMultiple(150, 50)?.toNumber()).toBe(3);
    expect(rMultiple(-75, 50)?.toNumber()).toBe(-1.5);
  });
  it("returns null, never zero, when risk is unknown, zero or negative", () => {
    expect(rMultiple(100, null)).toBeNull();
    expect(rMultiple(100, undefined)).toBeNull();
    expect(rMultiple(100, 0)).toBeNull();
    expect(rMultiple(100, -20)).toBeNull();
    expect(rMultiple(100, "")).toBeNull();
  });
});

describe("riskPercent", () => {
  it("expresses risk as a percentage of balance", () => {
    expect(riskPercent(50, 5000)?.toNumber()).toBe(1);
  });
  it("returns null for unusable inputs", () => {
    expect(riskPercent(null, 5000)).toBeNull();
    expect(riskPercent(50, 0)).toBeNull();
  });
});

describe("summarizeClosedTrades (reference example)", () => {
  const s = summarizeClosedTrades(reference);

  it("counts outcomes", () => {
    expect(s.totalTrades).toBe(5);
    expect(s.wins).toBe(2);
    expect(s.losses).toBe(2);
    expect(s.breakevens).toBe(1);
  });
  it("computes gross and net P&L", () => {
    expect(s.grossProfit.toNumber()).toBe(300);
    expect(s.grossLoss.toNumber()).toBe(150);
    expect(s.netPnl.toNumber()).toBe(150);
  });
  it("computes win rate over all closed trades, breakevens included", () => {
    expect(s.winRate?.toNumber()).toBe(0.4);
  });
  it("computes profit factor", () => {
    expect(s.profitFactor?.toNumber()).toBe(2);
  });
  it("computes monetary expectancy as net P&L per trade", () => {
    expect(s.monetaryExpectancy?.toNumber()).toBe(30);
  });
  it("computes average win and average loss", () => {
    expect(s.averageWin?.toNumber()).toBe(150);
    expect(s.averageLoss?.toNumber()).toBe(-75);
  });
  it("computes largest win and loss", () => {
    expect(s.largestWin?.toNumber()).toBe(200);
    expect(s.largestLoss?.toNumber()).toBe(-100);
  });
  it("averages R only over trades with valid risk", () => {
    expect(s.rEligibleTrades).toBe(4);
    // R values: 2, -1, 2, -1 => mean 0.5
    expect(s.averageR?.toNumber()).toBe(0.5);
  });
});

describe("summarizeClosedTrades (edge cases)", () => {
  it("returns null ratios for an empty journal", () => {
    const s = summarizeClosedTrades([]);
    expect(s.totalTrades).toBe(0);
    expect(s.winRate).toBeNull();
    expect(s.monetaryExpectancy).toBeNull();
    expect(s.profitFactor).toBeNull();
    expect(s.averageR).toBeNull();
    expect(s.netPnl.toNumber()).toBe(0);
  });
  it("returns null profit factor when there are no losing trades", () => {
    const s = summarizeClosedTrades([{ netPnl: 10 }, { netPnl: 20 }]);
    expect(s.profitFactor).toBeNull();
    expect(s.averageLoss).toBeNull();
    expect(s.winRate?.toNumber()).toBe(1);
  });
  it("treats only-breakeven trades as zero-profit with no profit factor", () => {
    const s = summarizeClosedTrades([{ netPnl: 0 }, { netPnl: 0 }]);
    expect(s.winRate?.toNumber()).toBe(0);
    expect(s.profitFactor).toBeNull();
    expect(s.monetaryExpectancy?.toNumber()).toBe(0);
  });
  it("computes streaks, with breakevens resetting both", () => {
    const pattern = [-1, -1, 1, 1, 1, -1, 0, 1, -1, -1, -1, -1].map((n) => ({ netPnl: n }));
    const s = summarizeClosedTrades(pattern);
    expect(s.longestWinStreak).toBe(3);
    expect(s.longestLossStreak).toBe(4);
  });
  it("handles identical timestamps and duplicate values as independent trades", () => {
    const s = summarizeClosedTrades([{ netPnl: 10 }, { netPnl: 10 }]);
    expect(s.totalTrades).toBe(2);
    expect(s.netPnl.toNumber()).toBe(20);
  });
});

describe("maxRealizedDrawdown", () => {
  it("measures the monetary decline on realized balance", () => {
    // Balances 800, 500, 600 from a 1000 start. Peak 1000, trough 500: 500 (50%).
    const dd = maxRealizedDrawdown(1000, [-200, -300, 100]);
    expect(dd.amount.toNumber()).toBe(500);
    expect(dd.percent?.toNumber()).toBe(50);
  });
  it("finds the largest monetary and largest percentage declines at different points", () => {
    // Hand-derived. Start 1000.
    // +900 -> 1900 (peak). -950 -> 950: decline 950, which is 50% of 1900.
    // +5000 -> 5950 (new peak). -2000 -> 3950: decline 2000, which is 33.6% of 5950.
    // Largest monetary decline: 2000. Largest percentage decline: 50%. Different points.
    const dd = maxRealizedDrawdown(1000, [900, -950, 5000, -2000]);
    expect(dd.amount.toNumber()).toBe(2000);
    expect(dd.percent?.toNumber()).toBe(50);
  });
  it("returns zero percentage and zero amount when the balance never falls below a peak", () => {
    const dd = maxRealizedDrawdown(1000, [100, 50, 25]);
    expect(dd.amount.toNumber()).toBe(0);
    expect(dd.percent?.toNumber()).toBe(0);
  });
  it("returns zero for an empty series rather than null", () => {
    const dd = maxRealizedDrawdown(1000, []);
    expect(dd.amount.toNumber()).toBe(0);
    expect(dd.percent?.toNumber()).toBe(0);
  });
  it("returns null percentage for a zero or negative starting balance", () => {
    expect(maxRealizedDrawdown(0, [-10]).percent).toBeNull();
    expect(maxRealizedDrawdown(-5, [10]).percent).toBeNull();
    expect(maxRealizedDrawdown("", [10]).percent).toBeNull();
  });
  it("flags when the balance reaches zero or below and allows percentages above 100", () => {
    // 100 -> -50 (dd 150, 150%)
    const dd = maxRealizedDrawdown(100, [-150]);
    expect(dd.reachedZeroOrBelow).toBe(true);
    expect(dd.percent?.toNumber()).toBe(150);
  });
  it("ignores records that are not numbers instead of treating them as zero", () => {
    const dd = maxRealizedDrawdown(1000, [-100, "abc" as unknown as number]);
    expect(dd.amount.toNumber()).toBe(100);
  });
});
