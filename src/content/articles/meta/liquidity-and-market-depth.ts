import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "liquidity-and-market-depth" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "liquidity-and-market-depth",
  title: "Liquidity and market depth: how much you can trade without moving the price",
  summary: "Liquidity is the ability to trade a size without moving the price much. This article reads a hypothetical order book, computes the average fill for a market order, and separates the spread from the cost of depth.",
  categorySlug: "market-microstructure",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define liquidity and market depth in terms of the orders available at each price level.", "Compute the average fill price and the cost relative to the best price for a market order that uses several levels.", "Distinguish the cost of the spread from the cost of consuming depth, and explain why they differ with order size."],
  prerequisites: ["how-prices-form", "bid-ask-spread-order-types"],
  related: ["how-prices-form", "bid-ask-spread-order-types", "costs-spread-commission-slippage"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
