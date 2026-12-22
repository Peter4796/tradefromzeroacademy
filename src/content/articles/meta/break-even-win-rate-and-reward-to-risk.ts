import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "break-even-win-rate-and-reward-to-risk" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "break-even-win-rate-and-reward-to-risk",
  title: "Break-even win rates and reward-to-risk: how much you must win",
  summary: "Reward-to-risk is the size of an average win relative to an average loss. This article derives the break-even win rate for any reward-to-risk ratio, shows how costs raise it, and explains the limits of the calculation.",
  categorySlug: "trading-mathematics",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define reward-to-risk as the average win divided by the average loss, both in R.", "Derive the break-even win rate 1 divided by (1 + R), and compute it for common ratios.", "Show how a cost per trade raises the break-even win rate, and explain why the result depends on the assumed ratio."],
  prerequisites: ["expectancy-and-the-trading-plan"],
  related: ["expectancy-and-the-trading-plan", "sample-size-and-why-a-few-trades-prove-little"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
