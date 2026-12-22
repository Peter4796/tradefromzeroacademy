/**
 * Learning pathways: ordered sequences of articles. A pathway page lists its steps and shows honestly
 * which ones are published. Prerequisites must come earlier in any pathway that contains them (tested).
 */
import type { Level } from "@/lib/content/types";

export interface Pathway {
  slug: string;
  title: string;
  summary: string;
  level: Level;
  steps: string[];
}

export const PATHWAYS: Pathway[] = [
  {
    slug: "foundations",
    title: "Foundations: how markets work",
    summary: "Start here if markets are new to you. The order runs from what trading is and who takes part, through how prices form and what trades cost, to the first risk arithmetic.",
    level: "Beginner",
    steps: [
      "what-is-trading",
      "market-participants",
      "how-prices-form",
      "bid-ask-spread-order-types",
      "liquidity-and-market-depth",
      "costs-spread-commission-slippage",
      "candlestick-anatomy",
      "forwards-futures-and-cfds",
      "leverage-margin-liquidation-risk",
    ],
  },
  {
    slug: "trading-mathematics",
    title: "Trading mathematics",
    summary: "The arithmetic behind a plan, from one trade's profit to the results of many. Each step uses the one before it.",
    level: "Beginner",
    steps: [
      "tick-size-and-profit-loss",
      "compounding-and-the-arithmetic-of-returns",
      "expectancy-and-the-trading-plan",
      "break-even-win-rate-and-reward-to-risk",
      "drawdowns-and-recovery",
      "position-size-risk-management",
    ],
  },
  {
    slug: "risk-and-records",
    title: "Risk and records",
    summary: "For readers who want the risk arithmetic first: leverage, drawdowns, sizing, and the journal that measures results.",
    level: "Beginner",
    steps: ["leverage-margin-liquidation-risk", "drawdowns-and-recovery", "position-size-risk-management", "trading-journal-why-keep-one"],
  },
  {
    slug: "execution",
    title: "Execution and costs",
    summary: "How prices are formed, how orders are filled, and what each trade really costs, including the fee schedule.",
    level: "Beginner",
    steps: ["how-prices-form", "bid-ask-spread-order-types", "liquidity-and-market-depth", "costs-spread-commission-slippage", "reading-a-fee-schedule"],
  },
  {
    slug: "evidence-and-testing",
    title: "Evidence and testing",
    summary: "How to tell a real result from luck: sample sizes, streaks, variance, ruin, multiple tests and honest backtests.",
    level: "Intermediate",
    steps: [
      "sample-size-and-why-a-few-trades-prove-little",
      "losing-streaks-under-a-fair-coin-model",
      "variance-of-trade-results",
      "risk-of-ruin-model",
      "multiple-testing-and-overfitting",
      "from-idea-to-testable-rule",
      "transaction-costs-in-a-backtest",
    ],
  },
  {
    slug: "contracts-and-prices",
    title: "Contracts and their prices",
    summary: "The contracts that give exposure to a price without owning the asset, and how their prices and payoffs are calculated.",
    level: "Intermediate",
    steps: ["forwards-futures-and-cfds", "cost-of-carry-and-futures-prices", "options-payoff-at-expiry", "gold-units-and-conversions"],
  },
  {
    slug: "money-over-time",
    title: "Money over time and claims",
    summary: "Why money now is worth more than money later, what inflation does to a return, and how to test a promised return.",
    level: "Intermediate",
    steps: ["compounding-and-the-arithmetic-of-returns", "present-value-and-interest-rates", "real-return-and-inflation", "guaranteed-returns-arithmetic"],
  },
];

export function getPathway(slug: string): Pathway | undefined {
  return PATHWAYS.find((p) => p.slug === slug);
}
