import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "cost-of-carry-and-futures-prices" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "cost-of-carry-and-futures-prices",
  title: "Cost of carry: how a futures price relates to the spot price",
  summary: "A futures price is linked to the spot price through the cost of holding the asset until delivery. This article derives the simplest form of that link, computes it for a hypothetical asset, and states the assumptions that make it hold.",
  categorySlug: "financial-markets-and-instruments",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define the spot price, the forward or futures price, and the cost of carry.", "Derive the no-income, no-storage forward price F = S × (1 + r)^t, and compute it for a hypothetical asset.", "Explain which assumptions the formula needs, and what changes when the asset pays income or has storage costs."],
  prerequisites: ["forwards-futures-and-cfds"],
  related: ["forwards-futures-and-cfds", "present-value-and-interest-rates"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
