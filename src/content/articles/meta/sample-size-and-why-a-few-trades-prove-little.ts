import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "sample-size-and-why-a-few-trades-prove-little" article. Derivation basis: a stated model and arithmetic. */
export const meta: ArticleMeta = {
  slug: "sample-size-and-why-a-few-trades-prove-little",
  title: "Why a few trades prove little: sample size and luck",
  summary: "A good early record can happen by chance. Using an explicit fair-coin model, this article shows how often a method with no edge looks good over 20 or 100 trades, and how wide a win rate's uncertainty is.",
  categorySlug: "probability-and-statistics",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Define a win rate and a sample, and explain why a measured win rate is an estimate.",
    "Compute the probability of a given number of wins under a stated fair-coin model.",
    "Compute the standard error of a win rate and an approximate range for it, and state the limits of that approximation.",
  ],
  prerequisites: ["expectancy-and-the-trading-plan"],
  related: ["expectancy-and-the-trading-plan", "compounding-and-the-arithmetic-of-returns"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: model and arithmetic re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
