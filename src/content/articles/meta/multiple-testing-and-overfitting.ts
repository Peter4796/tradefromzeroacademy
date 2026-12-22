import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "multiple-testing-and-overfitting" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "multiple-testing-and-overfitting",
  title: "Multiple testing and overfitting: why the best backtest is often luck",
  summary: "Testing many variants of a strategy on the same data makes a lucky result likely. This article computes how likely, explains why the best variant looks better than it is, and shows a simple correction.",
  categorySlug: "backtesting-and-validation",
  level: "Advanced",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Compute the probability that at least one of several independent tests is a false positive at a stated significance level.", "Explain how selecting the best of many variants on the same data inflates the apparent result.", "Apply a simple correction, and state the assumptions under which it is valid."],
  prerequisites: ["sample-size-and-why-a-few-trades-prove-little"],
  related: ["sample-size-and-why-a-few-trades-prove-little", "risk-of-ruin-model"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
