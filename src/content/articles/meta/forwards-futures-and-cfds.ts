import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "forwards-futures-and-cfds" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "forwards-futures-and-cfds",
  title: "Forwards, futures and CFDs: contracts that give exposure to a price",
  summary: "Several contracts give exposure to a price without owning the asset. This article compares forwards, futures and contracts for difference: how each is agreed, settled and priced, and how the profit and loss is calculated.",
  categorySlug: "financial-markets-and-instruments",
  level: "Beginner",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Define a forward, a futures contract and a contract for difference, and state how each is agreed and settled.", "Calculate the profit or loss on a position in each, from the entry price, the exit price and the contract size.", "Explain why the same price exposure can be obtained in different contracts, and what differs between them."],
  prerequisites: ["what-is-trading"],
  related: ["cost-of-carry-and-futures-prices", "options-payoff-at-expiry"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
