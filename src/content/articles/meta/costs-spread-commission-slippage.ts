import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "costs-spread-commission-slippage" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "costs-spread-commission-slippage",
  title: "Costs: spread, commission, financing and slippage",
  summary: "Every trade pays costs before it can make money. This article separates the main costs, shows how each one is calculated, and explains why a trade that looks profitable on the chart can lose money after costs.",
  categorySlug: "trading-platforms-and-execution",
  level: "Beginner",
  status: "draft",
  basis: "sourced",
  learningObjectives: [
    "List the main costs of a trade and calculate each for a worked example.",
    "Calculate the net result of a trade after all costs.",
    "Explain why slippage is not controlled by the trader and how it changes the calculation.",
  ],
  prerequisites: ["bid-ask-spread-order-types"],
  related: ["bid-ask-spread-order-types", "position-size-risk-management"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "Trading and Exchanges: Market Microstructure for Practitioners",
      publisher: "Larry Harris, Oxford University Press",
      year: 2003,
      url: null,
      supports: "Transaction costs, the components of execution cost and the role of spreads.",
      verification: "Confirm the chapters on transaction costs and the edition before publication.",
    },
    {
      title: "Empirical Market Microstructure: The Institutions, Economics, and Econometrics of Securities Trading",
      publisher: "Joel Hasbrouck, Oxford University Press",
      year: 2007,
      url: null,
      supports: "Measurement of execution costs and price impact.",
      verification: "Confirm the edition and page references before publication.",
    },
  ],
  reviewedBy: null,
};
