import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "bid-ask-spread-order-types" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "bid-ask-spread-order-types",
  title: "Understanding bid, ask, spread and order types",
  summary: "Every trade crosses a spread, and every order has a type that decides when and at what price it fills. This article explains bid and ask, the spread, and the market, limit and stop orders, with worked numbers for each.",
  categorySlug: "trading-platforms-and-execution",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Define bid, ask, spread and mid-price, and calculate the cost of crossing the spread.",
    "Explain how market, limit, stop and stop-limit orders behave when filled.",
    "Explain why a stop order does not guarantee the price at which it is filled.",
    "Identify which broker conditions to check before placing orders.",
  ],
  prerequisites: ["what-is-trading", "how-prices-form"],
  related: ["costs-spread-commission-slippage", "leverage-margin-liquidation-risk"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic and definitions re-checked independently; sourced claims removed; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
