import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "how-prices-form" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "how-prices-form",
  title: "How are prices formed in financial markets?",
  summary: "A price is the result of buyers and sellers agreeing on a trade. This article explains how buy and sell interest meets, why prices move when a trade consumes available orders, and what price discovery does and does not mean.",
  categorySlug: "market-microstructure",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Explain that a trade price is the price at which a buyer and a seller agree, not a value the market 'knows'.",
    "Describe how bids and offers meet in an order book, and when a trade happens.",
    "Explain why a large order can move the price, using a worked example.",
    "Explain what price discovery means and why it is a limited description.",
  ],
  prerequisites: ["what-is-trading"],
  related: ["bid-ask-spread-order-types", "costs-spread-commission-slippage"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic and definitions re-checked independently; sourced claims removed; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
