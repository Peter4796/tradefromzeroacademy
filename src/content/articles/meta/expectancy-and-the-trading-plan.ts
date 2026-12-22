import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "expectancy-and-the-trading-plan" article. Derivation basis: arithmetic with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "expectancy-and-the-trading-plan",
  title: "Expectancy: how the results of a trading plan add up",
  summary: "A plan is judged by the average result of many trades, not one trade. This article computes expectancy by hand, shows how costs reduce it, and works out the break-even win rate.",
  categorySlug: "trading-mathematics",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Define a result in R and compute expectancy from a win rate, an average win and an average loss.",
    "Show how a fixed cost per trade reduces expectancy, and find the cost that makes it zero.",
    "Compute the break-even win rate for a given reward-to-risk ratio, before and after costs.",
  ],
  prerequisites: [],
  related: ["drawdowns-and-recovery", "sample-size-and-why-a-few-trades-prove-little"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
