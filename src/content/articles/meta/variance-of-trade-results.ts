import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "variance-of-trade-results" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "variance-of-trade-results",
  title: "The variance of trade results: why the same average can mean very different risk",
  summary: "Two plans can have the same average result and very different spreads of outcomes. This article computes the mean and standard deviation of two hypothetical plans, shows how the spread changes the uncertainty of a sample average, and explains why the average alone is not enough.",
  categorySlug: "probability-and-statistics",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Compute the mean and standard deviation of a distribution of trade results from the probability of each outcome.", "Explain why two plans with the same mean can have different standard deviations, and what that means for risk.", "Compute the standard error of a sample mean from the standard deviation and the number of trades, and state the limits of the approximation."],
  prerequisites: ["sample-size-and-why-a-few-trades-prove-little", "expectancy-and-the-trading-plan"],
  related: ["expectancy-and-the-trading-plan", "sample-size-and-why-a-few-trades-prove-little", "drawdowns-and-recovery"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
