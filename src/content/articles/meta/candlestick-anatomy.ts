import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "candlestick-anatomy" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "candlestick-anatomy",
  title: "Candlestick anatomy: what the four prices of a bar show",
  summary: "A candlestick condenses four prices for a time period into a single bar. This article defines the open, high, low and close, derives the body and wick lengths, and explains why a candle describes a period but not what will happen next.",
  categorySlug: "chart-literacy",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define the open, high, low and close of a price bar, and state the range it covers.", "Derive the body and the upper and lower wicks from the four prices.", "Explain what a candle does and does not show about the period's price movement."],
  prerequisites: ["how-prices-form"],
  related: ["tick-size-and-profit-loss", "how-prices-form"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
