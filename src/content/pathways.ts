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
    summary: "Start here if markets are new to you. The order runs from what a market is, through prices and costs, to the risk arithmetic and a journal.",
    level: "Beginner",
    steps: [
      "what-is-trading",
      "how-prices-form",
      "bid-ask-spread-order-types",
      "costs-spread-commission-slippage",
      "leverage-margin-liquidation-risk",
      "position-size-risk-management",
      "trading-journal-why-keep-one",
    ],
  },
  {
    slug: "risk-and-records",
    title: "Risk and records",
    summary: "For readers who want the risk arithmetic first: sizing, leverage and the journal that measures results.",
    level: "Beginner",
    steps: ["leverage-margin-liquidation-risk", "position-size-risk-management", "trading-journal-why-keep-one"],
  },
  {
    slug: "execution",
    title: "Execution and costs",
    summary: "How prices are formed, how orders are filled, and what each trade really costs.",
    level: "Beginner",
    steps: ["how-prices-form", "bid-ask-spread-order-types", "costs-spread-commission-slippage"],
  },
];

export function getPathway(slug: string): Pathway | undefined {
  return PATHWAYS.find((p) => p.slug === slug);
}
