import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "drawdowns-and-recovery" article. Derivation basis: arithmetic with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "drawdowns-and-recovery",
  title: "Drawdowns and recovery: why a large loss is harder to undo than it looks",
  summary: "A 50% loss needs a 100% gain to recover. This article works through the arithmetic of drawdowns, why losses and gains do not cancel, and what that means for setting a loss limit.",
  categorySlug: "risk-management",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Define a drawdown and compute it from a peak and a current value.",
    "Derive and apply the gain needed to recover from a given drawdown.",
    "Show that a gain and a loss of the same percentage do not cancel, and explain why.",
  ],
  prerequisites: ["leverage-margin-liquidation-risk"],
  related: ["expectancy-and-the-trading-plan"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
