/**
 * Trading tools and calculators. Each live tool states its formula and limits on its page.
 * A tool marked "planned" shows an honest status page instead of an unfinished interface.
 */
export interface ToolEntry {
  slug: string;
  title: string;
  summary: string;
  status: "planned" | "live";
}

export const TOOLS: ToolEntry[] = [
  { slug: "gold-position-size", title: "Gold position size calculator", summary: "Size a gold position from account risk, stop distance and your broker's contract specification.", status: "live" },
  { slug: "position-size", title: "Position size calculator", summary: "Size any instrument from risk, stop distance, contract size, minimum size and increment.", status: "live" },
  { slug: "risk-reward", title: "Risk-to-reward calculator", summary: "Planned risk, potential reward, reward-to-risk ratio and the breakeven win rate for one trade.", status: "live" },
  { slug: "expectancy", title: "Trading expectancy calculator", summary: "Expected result per trade from win rate, average win and average loss, with an optional R figure.", status: "live" },
  { slug: "drawdown-recovery", title: "Drawdown recovery calculator", summary: "The percentage gain required to recover from a given drawdown or from peak and current balances.", status: "live" },
  { slug: "losing-streak-simulator", title: "Losing streak simulator", summary: "The exact probability of a losing run under a stated model, and what a streak costs at a fixed risk per trade.", status: "live" },
  { slug: "order-book-simulator", title: "Order book simulator", summary: "An interactive simulation of bids, asks, passive and aggressive orders and price impact. Simulation only.", status: "live" },
];

export function getTool(slug: string): ToolEntry | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
