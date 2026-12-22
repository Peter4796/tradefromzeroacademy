import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "what-is-trading" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "what-is-trading",
  title: "What is trading, and how do financial markets work?",
  summary: "Trading means agreeing to buy or sell a financial instrument at a price. This article explains what a market is, who takes part, how the main market structures differ, and where profit and loss come from.",
  categorySlug: "trading-fundamentals",
  level: "Beginner",
  status: "draft",
  basis: "sourced",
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
      title: "Options, Futures, and Other Derivatives (11th edition)",
      publisher: "John C. Hull, Pearson",
      year: 2021,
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
      title: "Triennial Central Bank Survey of foreign exchange and over-the-counter (OTC) derivatives markets in 2025",
      publisher: "Bank for International Settlements",
      year: 2025,
      url: "https://www.bis.org/publications/triennial-central-bank-survey-foreign-exchange-and-over-the-counter-otc-derivatives-markets-2025",
      supports: "Scale and structure of over-the-counter currency markets. Do not cite a figure without its edition and year.",
      verification: "Address and edition confirmed on the BIS page (2025 survey). No figure is used in this draft; the $9.6 trillion headline appears only in a linked title and must be checked in the release before use.",
    },
  ],
  reviewedBy: null,
};
