import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "losing-streaks-under-a-fair-coin-model" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "losing-streaks-under-a-fair-coin-model",
  title: "Losing streaks: how common they are under a fair-coin model",
  summary: "Long losing runs are expected even when each trade has no edge. Using an exact fair-coin calculation, this article shows how often runs of 3, 5, 7 and 10 losses occur in 20 and 100 trades.",
  categorySlug: "probability-and-statistics",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define a losing streak and state the fair-coin model in which each trade loses with probability one half.", "Read a table of exact probabilities for runs of a given length within a fixed number of trades.", "Explain why a losing streak is not, on its own, evidence that a method has changed."],
  prerequisites: ["sample-size-and-why-a-few-trades-prove-little"],
  related: ["risk-of-ruin-model", "drawdowns-and-recovery"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
