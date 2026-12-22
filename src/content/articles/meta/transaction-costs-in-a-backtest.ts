import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "transaction-costs-in-a-backtest" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "transaction-costs-in-a-backtest",
  title: "Transaction costs in a backtest: how a gross edge becomes a net one",
  summary: "A backtest that ignores costs can report a profit that disappears once costs are included. This article computes how a fixed cost per trade reduces a gross expectancy, finds the cost that eliminates it, and shows how the trade count magnifies the effect.",
  categorySlug: "backtesting-and-validation",
  level: "Advanced",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Compute the net expectancy of a backtested rule from its gross expectancy and a fixed cost per trade, in R.", "Find the cost per trade that makes the net expectancy zero, and explain why it equals the gross expectancy.", "Show how the number of trades scales the total result, and why a cost-free backtest overstates what is achievable."],
  prerequisites: ["expectancy-and-the-trading-plan", "multiple-testing-and-overfitting"],
  related: ["expectancy-and-the-trading-plan", "reading-a-fee-schedule"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
