import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "trading-journal-why-keep-one" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "trading-journal-why-keep-one",
  title: "Why every trader should maintain a trading journal",
  summary: "Memory is a poor record of trading. A journal turns each trade into data you can review: the plan, the risk, the outcome and whether you followed the rules. This article explains what to record, why small samples mislead, and how to keep the record honest.",
  categorySlug: "trading-psychology",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Explain why memory and recall make informal judgement of trading results unreliable.",
    "Calculate expectancy from a set of trades, and explain why a small sample is uncertain.",
    "Describe the minimum fields a journal needs, and why more fields are not always better.",
    "Describe the ways a journal can be made dishonest, and how to prevent them.",
  ],
  prerequisites: ["position-size-risk-management"],
  related: ["position-size-risk-management", "leverage-margin-liquidation-risk"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic and definitions re-checked independently; sourced claims removed; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
