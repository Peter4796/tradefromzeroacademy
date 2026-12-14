import { describe, expect, it } from "vitest";
import { calculatePositionSize, type PositionSizeInput } from "./position-size";
import {
  expectancy,
  gainNeededFromDrawdown,
  losingStreakProbability,
  recoveryFromBalances,
  riskReward,
  streakLossPercent,
} from "./trade-math";

/** Asserts a successful result and narrows its type. Fails the test otherwise. */
function must<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error("expected a successful result");
  return r as Extract<T, { ok: true }>;
}

// Reference inputs. Every expected value below is derived by hand in the comment beside it.
const gold: PositionSizeInput = {
  accountBalance: "10000",
  riskPercent: "1", // 1% of 10000 = 100
  entryPrice: "2000",
  stopPrice: "1990", // distance 10
  contractSize: "100", // 100 units per lot (example: check your broker)
  minLot: "0.01",
  lotStep: "0.01",
  costPerLot: null,
  slippagePerUnit: null,
};

describe("calculatePositionSize (gold, hand-derived)", () => {
  it("sizes a 1% risk on a 10 distance with 100 units per lot as 0.10 lots", () => {
    // Loss per lot = 10 × 100 = 1000. Raw lots = 100 / 1000 = 0.10. Lots = 0.10. Risk at stop = 100.
    const r = calculatePositionSize(gold);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lots.toNumber()).toBe(0.1);
    expect(r.lossAtStopPerLot.toNumber()).toBe(1000);
    expect(r.riskAtStop.toNumber()).toBe(100);
    expect(r.unusedRisk.toNumber()).toBe(0);
  });

  it("includes per-lot costs in the loss per lot", () => {
    // Loss per lot = 1000 + 5 = 1005. Raw = 100 / 1005 = 0.0995 → rounds down to 0.09. Risk = 0.09 × 1005 = 90.45.
    const r = calculatePositionSize({ ...gold, costPerLot: "5" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lots.toNumber()).toBe(0.09);
    expect(r.riskAtStop.toNumber()).toBe(90.45);
    expect(r.unusedRisk.toNumber()).toBe(9.55);
  });

  it("rounds down to the increment, never up, so risk never exceeds the intention", () => {
    // Distance 10.5 → loss per lot 1050. Raw = 100 / 1050 = 0.0952 → 0.09. Risk = 94.50.
    const r = calculatePositionSize({ ...gold, stopPrice: "1989.5" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lots.toNumber()).toBe(0.09);
    expect(r.riskAtStop.toNumber()).toBe(94.5);
    expect(r.riskAtStop.lte(r.plannedRisk)).toBe(true);
  });

  it("refuses when the smallest permitted lot would exceed the intended risk", () => {
    // Risk 5. Loss per lot 1000. Raw 0.005 → floor to 0.00 → below 0.01 minimum. Minimum lot risk = 0.01 × 1000 = 10 > 5.
    const r = calculatePositionSize({ ...gold, riskPercent: null, riskAmount: "5" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("below_minimum");
    expect(r.minimumLotRisk?.toNumber()).toBe(10);
    expect(r.message).toContain("more than the intended");
  });

  it("estimates a stress loss with slippage beyond the stop", () => {
    // Lots 0.10. Stop distance 10 plus slippage 2 = 12. Stress = 0.10 × 12 × 100 = 120.
    const r = calculatePositionSize({ ...gold, slippagePerUnit: "2" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stressLossAtStop?.toNumber()).toBe(120);
  });

  it("returns no stress estimate when no slippage allowance is given", () => {
    const r = calculatePositionSize(gold);
    expect(r.ok && r.stressLossAtStop).toBeNull();
  });
});

describe("calculatePositionSize (general units, hand-derived)", () => {
  it("sizes 2% of 5000 on a 2-point stop with one unit per lot as 50 units", () => {
    // Risk 100. Loss per unit 2. Raw 50. Units 50. Risk 100.
    const r = calculatePositionSize({
      accountBalance: "5000",
      riskPercent: "2",
      entryPrice: "50",
      stopPrice: "48",
      contractSize: "1",
      minLot: "1",
      lotStep: "1",
    });
    expect(r.ok && r.lots.toNumber()).toBe(50);
  });
  it("rounds 33.33 units down to 33", () => {
    // Risk 100. Loss per unit 3. Raw 33.33 → 33. Risk 99.
    const r = calculatePositionSize({
      accountBalance: "5000",
      riskAmount: "100",
      entryPrice: "10",
      stopPrice: "7",
      contractSize: "1",
      minLot: "1",
      lotStep: "1",
    });
    expect(r.ok && r.lots.toNumber()).toBe(33);
    expect(r.ok && r.riskAtStop.toNumber()).toBe(99);
  });
});

describe("calculatePositionSize: invalid and boundary inputs", () => {
  const cases: [string, Partial<PositionSizeInput>, string][] = [
    ["zero balance", { accountBalance: "0" }, "invalid_input"],
    ["negative balance", { accountBalance: "-100" }, "invalid_input"],
    ["zero entry", { entryPrice: "0" }, "invalid_input"],
    ["entry equal to stop", { stopPrice: "2000" }, "zero_stop_distance"],
    ["zero contract size", { contractSize: "0" }, "invalid_input"],
    ["negative costs", { costPerLot: "-1" }, "invalid_input"],
    ["risk percent above 100", { riskPercent: "150" }, "invalid_input"],
    ["both risk amount and percent", { riskAmount: "50" }, "invalid_input"],
    ["neither risk amount nor percent", { riskPercent: null }, "invalid_input"],
    ["non-numeric risk", { riskPercent: "abc" }, "invalid_input"],
  ];
  for (const [name, change, reason] of cases) {
    it(`rejects ${name}`, () => {
      const r = calculatePositionSize({ ...gold, ...change });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toBe(reason);
    });
  }
});

describe("riskReward (hand-derived)", () => {
  it("computes a 1:3 long trade with a 25% breakeven win rate", () => {
    // Risk 100 − 95 = 5. Reward 115 − 100 = 15. Ratio 3. Breakeven = 1 / (1 + 3) = 0.25.
    const r = riskReward("100", "95", "115", "long");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.ratio.toNumber()).toBe(3);
    expect(r.breakevenWinRate.toNumber()).toBe(0.25);
  });
  it("computes a 1:2 short trade", () => {
    // Risk 105 − 100 = 5. Reward 100 − 90 = 10. Ratio 2. Breakeven 1/3.
    const r = riskReward("100", "105", "90", "short");
    expect(r.ok && r.ratio.toNumber()).toBe(2);
    expect(r.ok && r.breakevenWinRate.toNumber()).toBeCloseTo(1 / 3, 12);
  });
  it("rejects a long trade whose stop is above the entry", () => {
    expect(riskReward("100", "105", "115", "long").ok).toBe(false);
  });
  it("rejects a short trade whose target is above the entry", () => {
    expect(riskReward("100", "105", "110", "short").ok).toBe(false);
  });
  it("rejects a zero or negative price", () => {
    expect(riskReward("0", "95", "115", "long").ok).toBe(false);
  });
});

describe("expectancy (hand-derived)", () => {
  it("gives 0.4 × 300 − 0.6 × 100 = 60 per trade, and 0.6R when average risk is 100", () => {
    const r = expectancy("40", "300", "100", "100");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.expectancy.toNumber()).toBe(60);
    expect(r.expectancyR?.toNumber()).toBe(0.6);
    expect(r.lossRate.toNumber()).toBe(60);
  });
  it("returns the full loss when the win rate is 0", () => {
    const r = expectancy("0", "300", "100");
    expect(r.ok && r.expectancy.toNumber()).toBe(-100);
  });
  it("returns the full win when the win rate is 100", () => {
    const r = expectancy("100", "300", "100");
    expect(r.ok && r.expectancy.toNumber()).toBe(300);
  });
  it("leaves R unknown when no average risk is given", () => {
    const r = expectancy("40", "300", "100");
    expect(r.ok && r.expectancyR).toBeNull();
  });
  it("rejects a win rate outside 0 to 100 and a negative loss", () => {
    expect(expectancy("120", "1", "1").ok).toBe(false);
    expect(expectancy("50", "1", "-1").ok).toBe(false);
  });
});

describe("drawdown recovery (hand-derived)", () => {
  it("needs a 100% gain to recover from a 50% drawdown", () => {
    const r = gainNeededFromDrawdown("50");
    expect(r.ok && r.percent.toNumber()).toBe(100);
  });
  it("needs a 25% gain to recover from a 20% drawdown", () => {
    const r = gainNeededFromDrawdown("20");
    expect(r.ok && r.percent.toNumber()).toBe(25);
  });
  it("needs nothing for a 0% drawdown", () => {
    expect(must(gainNeededFromDrawdown("0")).percent.toNumber()).toBe(0);
  });
  it("cannot recover from a 100% loss, and rejects values beyond it", () => {
    expect(gainNeededFromDrawdown("100").ok).toBe(false);
    expect(gainNeededFromDrawdown("-5").ok).toBe(false);
  });
  it("derives drawdown and gain from a peak of 10000 and current of 8000", () => {
    // Drawdown = 2000 / 10000 = 20%. Gain = 10000 / 8000 − 1 = 25%.
    const r = recoveryFromBalances("10000", "8000");
    expect(r.ok && r.drawdownPercent.toNumber()).toBe(20);
    expect(r.ok && r.gainNeededPercent.toNumber()).toBe(25);
  });
  it("refuses a zero current balance and a current balance above the peak", () => {
    expect(recoveryFromBalances("10000", "0").ok).toBe(false);
    expect(recoveryFromBalances("10000", "12000").ok).toBe(false);
    expect(recoveryFromBalances("0", "5").ok).toBe(false);
  });
});

describe("losing streak probability (exact, hand-derived)", () => {
  it("gives 3/8 for at least two losses in a row within three trades at 50% win rate", () => {
    // Sequences containing LL: LLL, LLW, WLL. Three of eight.
    const r = losingStreakProbability("50", 3, 2);
    expect(r.ok && r.probabilityAtLeastOne).toBeCloseTo(0.375, 12);
  });
  it("gives 1/2 for two losses in a row within four trades at 50%", () => {
    // Strings of length 4 without LL: 8 of 16.
    const r = losingStreakProbability("50", 4, 2);
    expect(r.ok && r.probabilityAtLeastOne).toBeCloseTo(0.5, 12);
  });
  it("gives 1 − 0.5^5 for at least one loss in five trades at 50%", () => {
    const r = losingStreakProbability("50", 5, 1);
    expect(r.ok && r.probabilityAtLeastOne).toBeCloseTo(0.96875, 12);
  });
  it("is 0 when every trade wins, and 1 when every trade loses", () => {
    expect(must(losingStreakProbability("100", 10, 1)).probabilityAtLeastOne).toBe(0);
    expect(must(losingStreakProbability("0", 3, 3)).probabilityAtLeastOne).toBe(1);
  });
  it("rejects streaks longer than the number of trades and invalid trade counts", () => {
    expect(losingStreakProbability("50", 3, 4).ok).toBe(false);
    expect(losingStreakProbability("50", 0, 1).ok).toBe(false);
    expect(losingStreakProbability("50", 2000, 1).ok).toBe(false);
  });
});

describe("streakLossPercent (hand-derived)", () => {
  it("loses about 2.97% from three consecutive 1% losses (1 − 0.99³)", () => {
    const r = streakLossPercent("1", 3);
    expect(r.ok && r.percent.toNumber()).toBeCloseTo(2.9701, 4);
  });
  it("rejects a 0% or 100% risk per trade", () => {
    expect(streakLossPercent("0", 3).ok).toBe(false);
    expect(streakLossPercent("100", 3).ok).toBe(false);
  });
});
