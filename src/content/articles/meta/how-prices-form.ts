import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "how-prices-form" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "how-prices-form",
  title: "How are prices formed in financial markets?",
  summary: "A price is the result of buyers and sellers agreeing on a trade. This article explains how buy and sell interest meets, why prices move when a trade consumes available orders, and what price discovery does and does not mean.",
  categorySlug: "market-microstructure",
  level: "Beginner",
  status: "draft",
  basis: "sourced",
  learningObjectives: [
    "Explain that a trade price is the price at which a buyer and a seller agree, not a value the market 'knows'.",
    "Describe how bids and offers meet in an order book, and when a trade happens.",
    "Explain why a large order can move the price, using a worked example.",
    "Explain what price discovery means and why it is a limited description.",
  ],
  prerequisites: ["what-is-trading"],
  related: ["bid-ask-spread-order-types", "costs-spread-commission-slippage"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "Trading and Exchanges: Market Microstructure for Practitioners",
      publisher: "Larry Harris, Oxford University Press",
      year: 2003,
      url: null,
      supports: "Price formation through order submission, matching and the role of liquidity.",
      verification: "Confirm the chapter references and the edition before publication.",
    },
    {
      title: "Empirical Market Microstructure: The Institutions, Economics, and Econometrics of Securities Trading",
      publisher: "Joel Hasbrouck, Oxford University Press",
      year: 2007,
      url: null,
      supports: "The concept of price discovery and how it is measured, including its assumptions.",
      verification: "Confirm the edition and the page references before publication.",
    },
  ],
  reviewedBy: null,
};
