import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "trading-journal-why-keep-one" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "trading-journal-why-keep-one",
  title: "Why every trader should maintain a trading journal",
  summary: "Memory is a poor record of trading. A journal turns each trade into data you can review: the plan, the risk, the outcome and whether you followed the rules. This article explains what to record, why small samples mislead, and how to keep the record honest.",
  categorySlug: "trading-psychology",
  level: "Beginner",
  status: "draft",
  basis: "sourced",
  learningObjectives: [
    "Explain why memory and recall make informal judgement of trading results unreliable.",
    "Calculate expectancy from a set of trades, and explain why a small sample is uncertain.",
    "Describe the minimum fields a journal needs, and why more fields are not always better.",
    "Describe the ways a journal can be made dishonest, and how to prevent them.",
  ],
  prerequisites: ["position-size-risk-management"],
  related: ["position-size-risk-management", "leverage-margin-liquidation-risk"],
  publishedAt: null,
  revisedAt: null,
  revisions: [{ date: "2026-12-14", note: "First draft for founder review. Not approved." }],
  sources: [
    {
      title: "The Psychology of Trading: Tools and Techniques for Minding the Markets",
      publisher: "Brett N. Steenbarger, Wiley",
      year: 2003,
      url: null,
      supports: "Keeping structured records of trades and reviewing them to identify patterns in behaviour. A practitioner's book, not a controlled study.",
      verification: "Confirm the edition and the relevant chapters. Present it as practitioner guidance, not as evidence of effect.",
    },
    {
      title: "Prospect Theory: An Analysis of Decision under Risk",
      publisher: "Daniel Kahneman and Amos Tversky, Econometrica",
      year: 1979,
      url: "https://www.econometricsociety.org/publications/econometrica/1979/03/01/prospect-theory-analysis-decision-under-risk",
      supports: "Evidence that people evaluate gains and losses relative to a reference point. The abstract states that the value function is steeper for losses than for gains. Full text requires access.",
      verification: "Bibliographic details and the abstract sentence confirmed on the Econometric Society page (Econometrica 47(2), March 1979, pp. 263-292 as listed). The paper studies choice in experiments, not trading. Full-text check pending.",
    },
  ],
  reviewedBy: null,
};
