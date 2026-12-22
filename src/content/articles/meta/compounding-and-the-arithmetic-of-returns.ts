import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "compounding-and-the-arithmetic-of-returns" article. Derivation basis: arithmetic with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "compounding-and-the-arithmetic-of-returns",
  title: "Compounding and the arithmetic of returns",
  summary: "Returns multiply rather than add. This article shows why a zero average can hide a loss, how monthly returns compound over a year, and why the sequence of returns matters.",
  categorySlug: "trading-mathematics",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: [
    "Compute a total return by multiplying growth factors, and explain why adding percentages is wrong.",
    "Distinguish an arithmetic average return from the compound (geometric) rate, and compute both for a given set of returns.",
    "Convert a periodic return into an annual total, and explain why compounding changes the result.",
  ],
  prerequisites: [],
  related: ["drawdowns-and-recovery", "expectancy-and-the-trading-plan"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: arithmetic re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
