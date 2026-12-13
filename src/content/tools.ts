export interface ToolEntry {
  slug: string;
  title: string;
  summary: string;
  status: "planned" | "live";
}

/** Trading tools. Calculators are built in P2; until then each shows its status honestly. */
export const TOOLS: ToolEntry[] = [
  { slug: "gold-position-size", title: "Gold position size calculator", summary: "Size a gold position from account risk, stop distance and broker contract specifications.", status: "planned" },
  { slug: "position-size", title: "Position size calculator", summary: "Instrument-specific sizing with contract specifications and currency conversion.", status: "planned" },
  { slug: "risk-reward", title: "Risk-to-reward calculator", summary: "Planned risk, potential reward and reward-to-risk ratio for a single trade.", status: "planned" },
  { slug: "expectancy", title: "Trading expectancy calculator", summary: "Expected result per trade from win rate, average win, average loss and costs.", status: "planned" },
  { slug: "drawdown-recovery", title: "Drawdown recovery calculator", summary: "The percentage gain required to recover from a given loss.", status: "planned" },
  { slug: "losing-streak-simulator", title: "Losing streak simulator", summary: "How losing streaks and position sizing affect a balance. An illustration, not a forecast.", status: "planned" },
  { slug: "order-book-simulator", title: "Order book simulator", summary: "An interactive simulation of bids, asks, passive and aggressive orders and price impact.", status: "planned" },
];

export function getTool(slug: string): ToolEntry | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
