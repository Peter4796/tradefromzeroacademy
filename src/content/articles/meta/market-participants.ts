import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "market-participants" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "market-participants",
  title: "Market participants: who takes the other side of a trade",
  summary: "Every trade has a buyer and a seller, but the roles behind them differ. This article describes what exchanges, clearing houses, brokers, dealers, investors and traders do, and why each role matters for the price you receive.",
  categorySlug: "market-microstructure",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Describe the functions of an exchange, a clearing house, a broker, a dealer or market maker, an investor, a trader and a hedger.", "Explain how a dealer earns from the spread and carries inventory risk.", "Explain why the same person can occupy more than one role, and why the role matters for the price and the risk."],
  prerequisites: ["what-is-trading"],
  related: ["what-is-trading", "liquidity-and-market-depth", "forwards-futures-and-cfds"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
