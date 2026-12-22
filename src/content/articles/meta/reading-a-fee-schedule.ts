import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "reading-a-fee-schedule" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "reading-a-fee-schedule",
  title: "Reading a broker's fee schedule: the costs of one round trip",
  summary: "A broker's charges appear in several places: the spread, commissions, financing and other fees. This article adds them up for one hypothetical trade, expresses the total as a share of the position, and shows what to check.",
  categorySlug: "broker-education",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Identify the main categories of charge in a broker's fee schedule: spread, commission, financing and other fees.", "Compute the total cost of one round trip from the spread, commission and financing figures.", "Express a cost as a percentage of the position value, and explain why the same fee can look small or large depending on the base."],
  prerequisites: ["costs-spread-commission-slippage"],
  related: ["costs-spread-commission-slippage", "expectancy-and-the-trading-plan"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
