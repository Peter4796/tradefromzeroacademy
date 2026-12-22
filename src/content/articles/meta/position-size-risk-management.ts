import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "position-size-risk-management" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "position-size-risk-management",
  title: "How to calculate position size and manage trading risk",
  summary: "Position size is decided before the trade, from the money you are willing to lose if the stop is hit. This article works through the calculation, the rounding rules that protect your limit, and the arithmetic of drawdowns.",
  categorySlug: "risk-management",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Calculate a position size from an account balance, a risk percentage and a stop distance.",
    "Explain why the size must be rounded down to the permitted increment, and what happens when the minimum size is too large.",
    "Calculate the gain needed to recover from a given drawdown.",
    "Explain why realised losses can exceed the planned risk.",
  ],
  prerequisites: ["bid-ask-spread-order-types", "leverage-margin-liquidation-risk"],
  related: ["trading-journal-why-keep-one", "leverage-margin-liquidation-risk"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic and definitions re-checked independently; sourced claims removed; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
