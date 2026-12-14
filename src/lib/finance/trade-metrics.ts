/**
 * Financial calculation engine for the trading journal.
 *
 * Methodology is documented in docs/FINANCIAL_CALCULATIONS.md. Every function
 * here is pure: it takes values and returns values, with no database or
 * framework dependency, so it can be tested against independently derived
 * reference examples.
 *
 * Monetary values use decimal.js rather than binary floating point.
 */
import Decimal from "decimal.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export type MoneyInput = string | number | Decimal;
export type Outcome = "win" | "loss" | "breakeven";

export interface ClosedTradeInput {
  /** Broker-reported net P&L in account currency, after costs. Signed. */
  netPnl: MoneyInput;
  /** Initial monetary risk in account currency. Null or missing when unknown. */
  initialRisk?: MoneyInput | null;
}

export interface TradeSummary {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  netPnl: Decimal;
  grossProfit: Decimal;
  /** Positive magnitude of all losing trades. */
  grossLoss: Decimal;
  /** Share of closed trades that were winners. Null when there are no trades. */
  winRate: Decimal | null;
  /** grossProfit / grossLoss. Null when there are no losing trades. */
  profitFactor: Decimal | null;
  /** Average net P&L per closed trade. Null when there are no trades. */
  monetaryExpectancy: Decimal | null;
  averageWin: Decimal | null;
  /** Negative value: the average net P&L of losing trades. */
  averageLoss: Decimal | null;
  largestWin: Decimal | null;
  largestLoss: Decimal | null;
  longestWinStreak: number;
  longestLossStreak: number;
  /** Trades with a valid initial risk. Only these contribute to R metrics. */
  rEligibleTrades: number;
  averageR: Decimal | null;
}

/** Parses a monetary input. Returns null for anything that is not a finite number. */
export function parseMoney(value: MoneyInput | null | undefined): Decimal | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  try {
    const d = new Decimal(value);
    return d.isFinite() ? d : null;
  } catch {
    return null;
  }
}

export function classifyOutcome(netPnl: MoneyInput): Outcome {
  const d = new Decimal(netPnl);
  if (d.gt(0)) return "win";
  if (d.lt(0)) return "loss";
  return "breakeven";
}

/**
 * R-multiple = net P&L / initial risk.
 * Returns null when initial risk is unknown, zero or negative. Unknown risk is
 * never treated as zero.
 */
export function rMultiple(netPnl: MoneyInput, initialRisk: MoneyInput | null | undefined): Decimal | null {
  const risk = parseMoney(initialRisk);
  if (risk === null || risk.lte(0)) return null;
  return new Decimal(netPnl).div(risk);
}

/**
 * Risk as a percentage of the balance supplied, e.g. 1 for 1%. Null when inputs are unusable.
 * The caller determines what the balance means. Pass the balance at trade entry to report
 * historical risk. Passing the starting balance gives normalised risk, which is NOT the
 * percentage actually risked on each historical trade.
 */
export function riskPercent(initialRisk: MoneyInput | null | undefined, balance: MoneyInput): Decimal | null {
  const risk = parseMoney(initialRisk);
  const bal = parseMoney(balance);
  if (risk === null || bal === null || risk.lte(0) || bal.lte(0)) return null;
  return risk.div(bal).mul(100);
}

export function summarizeClosedTrades(trades: ClosedTradeInput[]): TradeSummary {
  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let netPnl = new Decimal(0);
  let grossProfit = new Decimal(0);
  let grossLoss = new Decimal(0);
  let largestWin: Decimal | null = null;
  let largestLoss: Decimal | null = null;
  let rSum = new Decimal(0);
  let rEligible = 0;
  let winStreak = 0;
  let lossStreak = 0;
  let longestWin = 0;
  let longestLoss = 0;

  for (const trade of trades) {
    const pnl = new Decimal(trade.netPnl);
    const outcome = classifyOutcome(pnl);
    netPnl = netPnl.plus(pnl);

    if (outcome === "win") {
      wins++;
      grossProfit = grossProfit.plus(pnl);
      if (largestWin === null || pnl.gt(largestWin)) largestWin = pnl;
      winStreak++;
      lossStreak = 0;
      longestWin = Math.max(longestWin, winStreak);
    } else if (outcome === "loss") {
      losses++;
      grossLoss = grossLoss.plus(pnl.abs());
      if (largestLoss === null || pnl.lt(largestLoss)) largestLoss = pnl;
      lossStreak++;
      winStreak = 0;
      longestLoss = Math.max(longestLoss, lossStreak);
    } else {
      breakevens++;
      // A breakeven trade ends both streaks.
      winStreak = 0;
      lossStreak = 0;
    }

    const r = rMultiple(pnl, trade.initialRisk);
    if (r !== null) {
      rSum = rSum.plus(r);
      rEligible++;
    }
  }

  const total = trades.length;
  const hasTrades = total > 0;

  return {
    totalTrades: total,
    wins,
    losses,
    breakevens,
    netPnl,
    grossProfit,
    grossLoss,
    winRate: hasTrades ? new Decimal(wins).div(total) : null,
    profitFactor: grossLoss.isZero() ? null : grossProfit.div(grossLoss),
    monetaryExpectancy: hasTrades ? netPnl.div(total) : null,
    averageWin: wins > 0 ? grossProfit.div(wins) : null,
    averageLoss: losses > 0 ? grossLoss.div(losses).negated() : null,
    largestWin,
    largestLoss,
    longestWinStreak: longestWin,
    longestLossStreak: longestLoss,
    rEligibleTrades: rEligible,
    averageR: rEligible > 0 ? rSum.div(rEligible) : null,
  };
}

export interface DrawdownResult {
  /** Largest monetary decline from any prior peak, as a positive amount. Zero when there was no decline. */
  amount: Decimal;
  /**
   * Largest percentage decline from any prior peak, measured over every point in the series.
   * This is independent of `amount`: the two can occur at different points.
   * Zero when there was no decline. Null when the starting balance is not positive.
   */
  percent: Decimal | null;
  /** True if the realized balance reached zero or below. Percentages above 100 are then possible. */
  reachedZeroOrBelow: boolean;
}

/**
 * Maximum realized drawdown from closed-trade net P&L, in order.
 * Operates on realized balance only: starting balance plus cumulative closed P&L.
 * Deposits and withdrawals are not trading performance and must not be passed here;
 * see `buildAccountTimeline` for how cash movements are handled.
 */
export function maxRealizedDrawdown(startingBalance: MoneyInput, pnlSeries: MoneyInput[]): DrawdownResult {
  const start = parseMoney(startingBalance);
  if (start === null || start.lte(0)) {
    return { amount: new Decimal(0), percent: null, reachedZeroOrBelow: false };
  }

  let balance = start;
  let peak = start;
  let maxAmount = new Decimal(0);
  let maxPercent = new Decimal(0);
  let reachedZeroOrBelow = false;

  for (const pnl of pnlSeries) {
    const value = parseMoney(pnl);
    if (value === null) continue;
    balance = balance.plus(value);
    if (balance.lte(0)) reachedZeroOrBelow = true;
    if (balance.gt(peak)) peak = balance;
    const dd = peak.minus(balance);
    if (dd.gt(maxAmount)) maxAmount = dd;
    const pct = dd.div(peak).mul(100);
    if (pct.gt(maxPercent)) maxPercent = pct;
  }

  return { amount: maxAmount, percent: maxPercent, reachedZeroOrBelow };
}
