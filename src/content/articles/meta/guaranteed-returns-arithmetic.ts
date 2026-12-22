import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "guaranteed-returns-arithmetic" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "guaranteed-returns-arithmetic",
  title: "Guaranteed returns: what the arithmetic says about promises of certain profit",
  summary: "A promise of steady high returns with no risk can be tested with simple arithmetic. This article shows how fast compounding turns a monthly promise into an annual figure, and why a risk-free return above the market rate is a contradiction under stated assumptions.",
  categorySlug: "scam-awareness",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Convert a stated periodic return into an annual compound return.", "Explain why a return with no risk cannot persistently exceed the risk-free rate under a no-arbitrage assumption.", "Identify the questions that test a guaranteed-return claim against the arithmetic."],
  prerequisites: ["compounding-and-the-arithmetic-of-returns"],
  related: ["compounding-and-the-arithmetic-of-returns", "present-value-and-interest-rates"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
