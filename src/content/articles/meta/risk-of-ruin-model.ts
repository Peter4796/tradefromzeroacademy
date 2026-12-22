import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "risk-of-ruin-model" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "risk-of-ruin-model",
  title: "Risk of ruin: a gambler's ruin model for trading capital",
  summary: "A simple model shows how the chance of losing all capital depends on the edge, the win probability and the size of each risk. The model is exact for its assumptions and says little beyond them.",
  categorySlug: "probability-and-statistics",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["State the assumptions of the gambler's ruin model: unit risk, independent trades, a fixed win probability and an infinite horizon.", "Apply the ruin formula for a positive edge, and explain why ruin is certain when the edge is zero or negative.", "Explain how the number of risk units relates to the risk per trade, and why the model's assumptions limit its use."],
  prerequisites: ["sample-size-and-why-a-few-trades-prove-little"],
  related: ["sample-size-and-why-a-few-trades-prove-little", "losing-streaks-under-a-fair-coin-model"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
