import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "present-value-and-interest-rates" article. Derivation basis: arithmetic, definitions and stated models with hypothetical numbers. */
export const meta: ArticleMeta = {
  slug: "present-value-and-interest-rates",
  title: "Present value and interest rates: why a future payment is worth less today",
  summary: "Money received later is worth less than the same money now, because it could have been invested. This article derives the present value formula, works through bond prices, and shows how rate changes move prices.",
  categorySlug: "macroeconomics",
  level: "Intermediate",
  status: "published",
  basis: "derivation",
  learningObjectives: ["Derive the present value formula from the compounding formula, and compute the present value of a payment.", "Compute the price of a bond with annual coupons, and explain why the price equals face value when the coupon rate equals the discount rate.", "Explain why a rise in the discount rate lowers the price of a fixed payment."],
  prerequisites: ["compounding-and-the-arithmetic-of-returns"],
  related: ["real-return-and-inflation", "compounding-and-the-arithmetic-of-returns"],
  publishedAt: "2026-12-22",
  revisedAt: null,
  revisions: [{ date: "2026-12-22", note: "First publication. Derivation article: calculations re-computed independently; no external sources." }],
  sources: [],
  reviewedBy: "Figures and arithmetic re-computed independently. No external source is cited. Not reviewed by a named editor.",
};
