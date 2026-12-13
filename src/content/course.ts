export interface CourseModule {
  number: number;
  slug: string;
  title: string;
  summary: string;
}

/** Provisional curriculum from the blueprint. Subject to founder review. */
export const COURSE_MODULES: CourseModule[] = [
  { number: 1, slug: "market-foundations", title: "Financial market foundations", summary: "Market participants, instruments, exchanges, OTC markets and price discovery." },
  { number: 2, slug: "instruments-and-execution", title: "Trading instruments and execution", summary: "Forex, CFDs, futures, equities, order types, spreads, leverage, margin and execution." },
  { number: 3, slug: "mathematics-and-risk", title: "Trading mathematics and risk management", summary: "Position sizing, risk-to-reward, expectancy, drawdown, probability and capital preservation." },
  { number: 4, slug: "chart-literacy", title: "Chart literacy", summary: "Candlesticks, chart types, timeframes, volatility and interpreting price information." },
  { number: 5, slug: "market-structure", title: "Market structure", summary: "Trends, ranges, swings, structural breaks and contextual market analysis." },
  { number: 6, slug: "market-microstructure", title: "Market microstructure", summary: "Order books, liquidity, aggressive and passive orders, market depth, order flow and price impact." },
  { number: 7, slug: "institutional-execution", title: "Institutional execution", summary: "Execution algorithms, order fragmentation, market impact, institutional constraints and execution objectives." },
  { number: 8, slug: "ict-and-smart-money", title: "ICT and Smart Money Concepts", summary: "Commonly used frameworks, with critical examination of their assumptions and evidentiary limitations." },
  { number: 9, slug: "macroeconomics", title: "Macroeconomics", summary: "Interest rates, inflation, monetary policy, employment, currencies, bonds and economic releases." },
  { number: 10, slug: "gold-specialization", title: "Gold trading specialization", summary: "Gold market characteristics, macroeconomic drivers, trading sessions, volatility, execution and risk." },
  { number: 11, slug: "strategy-validation", title: "Strategy development and validation", summary: "Hypotheses, rules, backtesting, forward testing, sample sizes, transaction costs and evaluation." },
  { number: 12, slug: "psychology-and-independence", title: "Trading psychology and independent development", summary: "Behavioural biases, emotional regulation, discipline, deliberate practice, journalling and improvement." },
];
