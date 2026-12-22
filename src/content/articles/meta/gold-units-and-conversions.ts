import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "gold-units-and-conversions" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "gold-units-and-conversions",
  title: "Gold units and conversions: ounces, grams and fine content",
  summary: "Gold is weighed in troy ounces, and bars are described by their fineness. This article sets out the units, converts a price per ounce to a price per gram, and computes the fine gold content and value of a hypothetical bar.",
  categorySlug: "gold-trading",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define the troy ounce and convert between troy ounces and grams.", "Convert a price per troy ounce into a price per gram, and back again.", "Compute the fine gold content of a bar from its weight and fineness, and its value at a stated price."],
  prerequisites: ["tick-size-and-profit-loss"],
  related: ["tick-size-and-profit-loss", "real-return-and-inflation"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
