import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "what-is-trading" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "what-is-trading",
  title: "What is trading, and how do financial markets work?",
  summary: "Trading means agreeing to buy or sell a financial instrument at a price. This article explains what a market is, who takes part, how the main market structures differ, and where profit and loss come from.",
  categorySlug: "trading-fundamentals",
  level: "Beginner",
  status: "draft",
  learningObjectives: [
    "Define a financial market, a financial instrument and a trade.",
    "Explain where profit and loss come from for a long and a short position, including costs.",
    "Distinguish exchange-traded, over-the-counter and dealer-quoted markets.",
    "Explain why derivative profits and losses sum to zero before costs, and why this does not hold for shares in general.",
  ],
  prerequisites: [],
  related: ["how-prices-form", "bid-ask-spread-order-types", "leverage-margin-liquidation-risk"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "Options, Futures, and Other Derivatives (current edition)",
      publisher: "John C. Hull, Pearson",
      year: null,
      url: null,
      supports: "Definitions of forwards and futures, the role of exchanges and clearing, and the zero-sum property of derivative contracts before costs.",
      verification: "Confirm the edition and the chapter references before publication.",
    },
    {
      title: "Trading and Exchanges: Market Microstructure for Practitioners",
      publisher: "Larry Harris, Oxford University Press",
      year: 2003,
      url: null,
      supports: "Comparison of order-driven exchanges with dealer and over-the-counter markets.",
      verification: "Confirm the publication details and the relevant chapter before publication.",
    },
    {
      title: "Triennial Central Bank Survey of foreign exchange and OTC derivatives markets",
      publisher: "Bank for International Settlements",
      year: null,
      url: null,
      supports: "Scale and structure of over-the-counter currency markets. Do not cite a figure without its edition and year.",
      verification: "Identify the latest edition and cite its year and figures exactly. No figure is used in this draft.",
    },
  ],
  reviewedBy: null,
};
