import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "from-idea-to-testable-rule" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "from-idea-to-testable-rule",
  title: "From an idea to a testable rule: writing a trading hypothesis you can falsify",
  summary: "A trading idea becomes useful only when it is stated as a rule that could be shown wrong. This article shows how to turn an informal idea into a precise, testable statement, with the data and the success criterion defined before the test.",
  categorySlug: "strategy-development",
  level: "Advanced",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Distinguish an informal trading idea from a testable hypothesis, using the criterion that the hypothesis could be shown false.", "Write a rule with defined inputs, an entry, an exit, a measure and a threshold for success.", "Define the data, the sample size and the decision rule before testing, and explain why this reduces the risk of fitting noise."],
  prerequisites: ["multiple-testing-and-overfitting"],
  related: ["multiple-testing-and-overfitting", "sample-size-and-why-a-few-trades-prove-little"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
