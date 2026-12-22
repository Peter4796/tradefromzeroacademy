import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "options-payoff-at-expiry" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "options-payoff-at-expiry",
  title: "Options and their payoff at expiry: what a call and a put are worth",
  summary: "An option gives a right, not an obligation, to trade at a stated price. This article derives the payoff of a call and a put at expiry, computes the break-even price, and shows how the premium changes the result.",
  categorySlug: "financial-markets-and-instruments",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define a call and a put option, the strike price, the premium and expiry.", "Derive the payoff at expiry of a long call and a long put, and compute the profit after the premium.", "Compute the break-even price at expiry and explain why the premium is a cost that must be recovered."],
  prerequisites: ["forwards-futures-and-cfds"],
  related: ["forwards-futures-and-cfds", "cost-of-carry-and-futures-prices"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
