import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "real-return-and-inflation" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "real-return-and-inflation",
  title: "Real return and inflation: what your money can actually buy",
  summary: "A nominal return is the change in money. A real return is the change in purchasing power. This article derives the exact formula, shows how close the simple subtraction is, and explains why inflation can erase a gain.",
  categorySlug: "macroeconomics",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Distinguish a nominal return from a real return, and define inflation as a rise in the general price level.", "Derive the real return from the nominal return and the inflation rate, and compute it exactly.", "Explain when the simple subtraction of inflation from the nominal return is a good approximation, and when it is not."],
  prerequisites: ["compounding-and-the-arithmetic-of-returns"],
  related: ["present-value-and-interest-rates", "compounding-and-the-arithmetic-of-returns"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
