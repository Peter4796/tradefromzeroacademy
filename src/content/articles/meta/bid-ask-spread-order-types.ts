import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "bid-ask-spread-order-types" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "bid-ask-spread-order-types",
  title: "Understanding bid, ask, spread and order types",
  summary: "Every trade crosses a spread, and every order has a type that decides when and at what price it fills. This article explains bid and ask, the spread, and the market, limit and stop orders, with worked numbers for each.",
  categorySlug: "trading-platforms-and-execution",
  level: "Beginner",
  status: "draft",
  basis: "sourced",
  learningObjectives: [
    "Define bid, ask, spread and mid-price, and calculate the cost of crossing the spread.",
    "Explain how market, limit, stop and stop-limit orders behave when filled.",
    "Explain why a stop order does not guarantee the price at which it is filled.",
    "Identify which broker conditions to check before placing orders.",
  ],
  prerequisites: ["what-is-trading", "how-prices-form"],
  related: ["costs-spread-commission-slippage", "leverage-margin-liquidation-risk"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "Trading and Exchanges: Market Microstructure for Practitioners",
      publisher: "Larry Harris, Oxford University Press",
      year: 2003,
      url: null,
      supports: "Definitions of quoted spread, market orders and limit orders, and their execution trade-offs.",
      verification: "Confirm the chapter references and the edition before publication.",
    },
    {
      title: "Options, Futures, and Other Derivatives (current edition)",
      publisher: "John C. Hull, Pearson",
      year: null,
      url: null,
      supports: "Stop-loss orders and the difference between a stop and a guaranteed exit.",
      verification: "Confirm the edition and the relevant chapter before publication. Check each broker's own order definitions.",
    },
  ],
  reviewedBy: null,
};
