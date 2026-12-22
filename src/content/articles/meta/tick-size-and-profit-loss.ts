import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "tick-size-and-profit-loss" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "tick-size-and-profit-loss",
  title: "Tick size and tick value: calculating profit and loss in points",
  summary: "Many instruments quote prices in ticks, and each tick has a fixed value per contract. This article converts price moves into ticks and currency, with a hypothetical contract, and shows how commissions change the net result.",
  categorySlug: "trading-mathematics",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define a tick and a tick value, and convert a price move into ticks and then into currency.", "Compute the gross and net profit or loss on a long or short position for a hypothetical contract.", "Check a profit-and-loss figure against the contract specification, and explain why the specification governs the calculation."],
  prerequisites: ["what-is-trading"],
  related: ["costs-spread-commission-slippage", "position-size-risk-management"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
