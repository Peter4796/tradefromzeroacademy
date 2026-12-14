import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "leverage-margin-liquidation-risk" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "leverage-margin-liquidation-risk",
  title: "Understanding leverage, margin and liquidation risk",
  summary: "Leverage lets a small deposit control a larger position. It multiplies gains and losses alike, and it can force a position to close. This article works through the arithmetic of margin and the point at which a position is liquidated.",
  categorySlug: "trading-mathematics",
  level: "Beginner",
  status: "draft",
  learningObjectives: [
    "Define leverage, margin, equity and notional value, and calculate them for a position.",
    "Show how leverage multiplies a percentage move in both directions.",
    "Calculate the price at which a leveraged long position reaches a maintenance margin level.",
    "Explain why a broker's close-out can realise a larger loss than planned.",
  ],
  prerequisites: ["what-is-trading", "bid-ask-spread-order-types"],
  related: ["position-size-risk-management", "trading-journal-why-keep-one"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "Measures on the marketing, distribution or sale of contracts for difference to retail investors",
      publisher: "European Securities and Markets Authority (ESMA)",
      year: 2018,
      url: null,
      supports: "Retail CFD leverage limits and the negative balance protection requirement in the European Union, as examples of regulatory conventions.",
      verification: "Confirm the decision's title, date and current status. Rules have changed since 2018. Do not state a limit without its current source.",
    },
    {
      title: "Options, Futures, and Other Derivatives (current edition)",
      publisher: "John C. Hull, Pearson",
      year: null,
      url: null,
      supports: "Margin accounts and the role of variation margin in derivatives.",
      verification: "Confirm the edition and the chapter on margin before publication.",
    },
  ],
  reviewedBy: null,
};
