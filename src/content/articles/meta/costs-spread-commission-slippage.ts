import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "costs-spread-commission-slippage" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "costs-spread-commission-slippage",
  title: "Costs: spread, commission, financing and slippage",
  summary: "Every trade pays costs before it can make money. This article separates the main costs, shows how each one is calculated, and explains why a trade that looks profitable on the chart can lose money after costs.",
  categorySlug: "trading-platforms-and-execution",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "List the main costs of a trade and calculate each for a worked example.",
    "Calculate the net result of a trade after all costs.",
    "Explain why slippage is not controlled by the trader and how it changes the calculation.",
  ],
  prerequisites: ["bid-ask-spread-order-types"],
  related: ["bid-ask-spread-order-types", "position-size-risk-management"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic and definitions re-checked independently; sourced claims removed; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
