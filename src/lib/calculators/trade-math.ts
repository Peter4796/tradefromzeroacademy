/**
 * Risk-to-reward, expectancy, drawdown recovery and losing-streak calculators.
 * Pure functions. Each returns a reasoned failure rather than a misleading number.
 */
import Decimal from "decimal.js";
import { parseMoney, type MoneyInput } from "@/lib/finance/trade-metrics";

export type Direction = "long" | "short";

export type RiskRewardResult =
  | { ok: true; risk: Decimal; reward: Decimal; ratio: Decimal; breakevenWinRate: Decimal }
  | { ok: false; message: string };

/**
 * Risk-to-reward for a planned trade. Breakeven win rate is 1 / (1 + R), before costs:
 * the win rate at which expected P&L is zero when a win equals R times the loss.
 */
export function riskReward(entry: MoneyInput, stop: MoneyInput, target: MoneyInput, direction: Direction): RiskRewardResult {
  const e = parseMoney(entry), s = parseMoney(stop), t = parseMoney(target);
  if (e === null || s === null || t === null || e.lte(0) || s.lte(0) || t.lte(0)) {
    return { ok: false, message: "Enter entry, stop and target prices greater than zero." };
  }
  const sensible = direction === "long" ? s.lt(e) && e.lt(t) : t.lt(e) && e.lt(s);
  if (!sensible) {
    return {
      ok: false,
      message:
        direction === "long"
          ? "For a long trade the stop must be below the entry and the target above it."
          : "For a short trade the target must be below the entry and the stop above it.",
    };
  }
  const risk = e.minus(s).abs();
  const reward = t.minus(e).abs();
  const ratio = reward.div(risk);
  return { ok: true, risk, reward, ratio, breakevenWinRate: new Decimal(1).div(new Decimal(1).plus(ratio)) };
}

export type ExpectancyResult =
  | { ok: true; expectancy: Decimal; expectancyR: Decimal | null; lossRate: Decimal }
  | { ok: false; message: string };

/**
 * Expectancy per trade = winRate × avgWin − (1 − winRate) × avgLoss, with avgLoss a positive magnitude.
 * The win rate is entered as 0 to 100. Expectancy in R divides by the average initial risk, when given.
 * A small sample gives an unreliable expectancy: the result describes the sample, not a forecast.
 */
export function expectancy(
  winRatePercent: MoneyInput,
  avgWin: MoneyInput,
  avgLoss: MoneyInput,
  avgRisk?: MoneyInput | null,
): ExpectancyResult {
  const wr = parseMoney(winRatePercent), w = parseMoney(avgWin), l = parseMoney(avgLoss);
  if (wr === null || wr.lt(0) || wr.gt(100)) return { ok: false, message: "Win rate must be between 0 and 100." };
  if (w === null || w.lt(0)) return { ok: false, message: "Average win must be zero or more." };
  if (l === null || l.lt(0)) return { ok: false, message: "Average loss must be entered as a positive amount." };
  const p = wr.div(100);
  const value = p.mul(w).minus(new Decimal(1).minus(p).mul(l));
  const risk = avgRisk == null || avgRisk === "" ? null : parseMoney(avgRisk);
  const expectancyR = risk !== null && risk.gt(0) ? value.div(risk) : null;
  return { ok: true, expectancy: value, expectancyR, lossRate: new Decimal(1).minus(p).mul(100) };
}

export type PercentResult = { ok: true; percent: Decimal } | { ok: false; message: string };

/**
 * Gain needed to recover from a percentage drawdown d: d / (1 − d).
 * A 50% drawdown needs a 100% gain. A 100% drawdown cannot be recovered from, so it is rejected.
 */
export function gainNeededFromDrawdown(drawdownPercent: MoneyInput): PercentResult {
  const d = parseMoney(drawdownPercent);
  if (d === null || d.lt(0) || d.gte(100)) {
    return { ok: false, message: "Enter a drawdown from 0 up to, but not including, 100%. A 100% loss leaves nothing to recover." };
  }
  return { ok: true, percent: d.div(new Decimal(100).minus(d)).mul(100) };
}

/** Drawdown and gain needed, from a peak balance and a current balance. */
export function recoveryFromBalances(
  peak: MoneyInput,
  current: MoneyInput,
): { ok: true; drawdownPercent: Decimal; gainNeededPercent: Decimal } | { ok: false; message: string } {
  const p = parseMoney(peak), c = parseMoney(current);
  if (p === null || p.lte(0)) return { ok: false, message: "Enter a peak balance greater than zero." };
  if (c === null || c.lte(0)) {
    return { ok: false, message: "Enter a current balance greater than zero. A zero balance cannot recover without new capital." };
  }
  if (c.gt(p)) return { ok: false, message: "The current balance is above the peak, so there is no drawdown to recover." };
  return {
    ok: true,
    drawdownPercent: p.minus(c).div(p).mul(100),
    gainNeededPercent: p.div(c).minus(1).mul(100),
  };
}

export type StreakResult = { ok: true; probabilityAtLeastOne: number } | { ok: false; message: string };

/**
 * Exact probability of at least one run of `streak` consecutive losing trades within `trades` trades,
 * assuming independent trades with a fixed win rate. This is a probability model, not a forecast:
 * real outcomes are rarely independent or constant in rate. Probabilities are plain numbers, not money.
 */
export function losingStreakProbability(winRatePercent: MoneyInput, trades: number, streak: number): StreakResult {
  const wr = parseMoney(winRatePercent);
  if (wr === null || wr.lt(0) || wr.gt(100)) return { ok: false, message: "Win rate must be between 0 and 100." };
  if (!Number.isInteger(trades) || trades < 1 || trades > 1000) {
    return { ok: false, message: "Number of trades must be a whole number from 1 to 1000." };
  }
  if (!Number.isInteger(streak) || streak < 1 || streak > trades) {
    return { ok: false, message: "Streak length must be a whole number from 1 up to the number of trades." };
  }

  const p = wr.div(100).toNumber();
  const q = 1 - p;
  // state[r]: probability of currently being in a run of r losses, with no run of `streak` reached yet.
  let state = new Array<number>(streak).fill(0);
  state[0] = 1;
  let hit = 0;
  for (let i = 0; i < trades; i++) {
    const next = new Array<number>(streak).fill(0);
    for (let r = 0; r < streak; r++) {
      const pr = state[r];
      if (pr === 0) continue;
      next[0] += pr * p; // a win resets the run
      if (r + 1 === streak) hit += pr * q;
      else next[r + 1] += pr * q;
    }
    state = next;
  }
  return { ok: true, probabilityAtLeastOne: hit };
}

/** Share of the balance lost by `streak` consecutive losses at a fixed percentage risk, compounding: 1 − (1 − r)^n. */
export function streakLossPercent(riskPerTradePercent: MoneyInput, streak: number): PercentResult {
  const r = parseMoney(riskPerTradePercent);
  if (r === null || r.lte(0) || r.gte(100)) return { ok: false, message: "Risk per trade must be above 0% and below 100%." };
  if (!Number.isInteger(streak) || streak < 0) return { ok: false, message: "Streak length must be a whole number of zero or more." };
  return { ok: true, percent: new Decimal(1).minus(new Decimal(1).minus(r.div(100)).pow(streak)).mul(100) };
}
