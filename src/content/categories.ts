export type Level = "Beginner" | "Intermediate" | "Advanced";

export interface Category {
  slug: string;
  title: string;
  summary: string;
  /** Typical starting level for the category's content. */
  level: Level;
}

/** The 18 Free Academy categories from the blueprint. Articles are not yet approved. */
export const CATEGORIES: Category[] = [
  { slug: "trading-fundamentals", title: "Trading fundamentals", summary: "What trading is, how positions work and how profit and loss are generated.", level: "Beginner" },
  { slug: "financial-markets-and-instruments", title: "Financial markets and instruments", summary: "Exchanges, OTC markets, equities, forex, futures, CFDs and how each one is structured.", level: "Beginner" },
  { slug: "trading-platforms-and-execution", title: "Trading platforms and execution", summary: "Order types, spreads, slippage and what happens between clicking a button and a fill.", level: "Beginner" },
  { slug: "trading-mathematics", title: "Trading mathematics", summary: "Position sizing, risk-to-reward, expectancy and the arithmetic behind a trading plan.", level: "Beginner" },
  { slug: "risk-management", title: "Risk management", summary: "Capital preservation, drawdowns, leverage and why survival comes before returns.", level: "Beginner" },
  { slug: "chart-literacy", title: "Chart literacy", summary: "Candlesticks, timeframes, volatility and reading price as information rather than prediction.", level: "Beginner" },
  { slug: "market-structure", title: "Market structure", summary: "Trends, ranges, swings and structural breaks, and the limits of interpreting them.", level: "Intermediate" },
  { slug: "market-microstructure", title: "Market microstructure", summary: "Order books, liquidity, passive and aggressive orders, and how prices form.", level: "Intermediate" },
  { slug: "institutional-trading-and-execution", title: "Institutional trading and execution", summary: "Execution algorithms, market impact and the constraints large participants face.", level: "Advanced" },
  { slug: "ict-and-smart-money-concepts", title: "ICT and Smart Money Concepts", summary: "A critical examination of popular frameworks: their claims, assumptions and evidentiary limits.", level: "Intermediate" },
  { slug: "gold-trading", title: "Gold trading", summary: "Gold market characteristics, macroeconomic drivers, sessions and volatility.", level: "Intermediate" },
  { slug: "macroeconomics", title: "Macroeconomics", summary: "Interest rates, inflation, monetary policy and how economic releases move markets.", level: "Intermediate" },
  { slug: "trading-psychology", title: "Trading psychology", summary: "Behavioural biases, emotional regulation and building discipline through deliberate practice.", level: "Beginner" },
  { slug: "probability-and-statistics", title: "Probability and statistics", summary: "Randomness, sample sizes and why a few winning trades prove very little.", level: "Intermediate" },
  { slug: "strategy-development", title: "Strategy development", summary: "Turning a hypothesis into testable rules without fooling yourself.", level: "Advanced" },
  { slug: "backtesting-and-validation", title: "Backtesting and validation", summary: "Historical testing, forward testing, transaction costs and overfitting.", level: "Advanced" },
  { slug: "broker-education", title: "Broker education", summary: "How brokers earn money, what to check in their terms and how to read account conditions.", level: "Beginner" },
  { slug: "scam-awareness", title: "Scam awareness", summary: "Recognising signal sellers, guaranteed-return claims and fraudulent platforms.", level: "Beginner" },
];

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
