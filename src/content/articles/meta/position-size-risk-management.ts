import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "position-size-risk-management" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "position-size-risk-management",
  title: "How to calculate position size and manage trading risk",
  summary: "Position size is decided before the trade, from the money you are willing to lose if the stop is hit. This article works through the calculation, the rounding rules that protect your limit, and the arithmetic of drawdowns.",
  categorySlug: "risk-management",
  level: "Intermediate",
  status: "draft",
  basis: "sourced",
  learningObjectives: [
    "Calculate a position size from an account balance, a risk percentage and a stop distance.",
    "Explain why the size must be rounded down to the permitted increment, and what happens when the minimum size is too large.",
    "Calculate the gain needed to recover from a given drawdown.",
    "Explain why realised losses can exceed the planned risk.",
  ],
  prerequisites: ["bid-ask-spread-order-types", "leverage-margin-liquidation-risk"],
  related: ["trading-journal-why-keep-one", "leverage-margin-liquidation-risk"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "The Mathematics of Money Management: Risk Analysis Techniques for Traders",
      publisher: "Ralph Vince, Wiley",
      year: 1992,
      url: null,
      supports: "The relationship between position sizing, drawdown and the risk of ruin under a stated model.",
      verification: "Confirm the edition and the chapters on position sizing before publication. The model's assumptions must be stated when used.",
    },
    {
      title: "A New Interpretation of Information Rate",
      publisher: "John L. Kelly Jr., Bell System Technical Journal",
      year: 1956,
      url: null,
      supports: "The origin of the Kelly criterion. Mentioned to explain why sizing formulas that maximise growth assume known probabilities.",
      verification: "Confirm the volume and page references before publication. This article does not recommend the Kelly fraction.",
    },
  ],
  reviewedBy: null,
};
