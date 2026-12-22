import type { ArticleMeta } from "@/lib/content/types";

/** Metadata for the "leverage-margin-liquidation-risk" article. Kept in TypeScript so it is type-checked and unit-tested. */
export const meta: ArticleMeta = {
  slug: "leverage-margin-liquidation-risk",
  title: "Understanding leverage, margin and liquidation risk",
  summary: "Leverage lets a small deposit control a larger position. It multiplies gains and losses alike, and it can force a position to close. This article works through the arithmetic of margin and the point at which a position is liquidated.",
  categorySlug: "trading-mathematics",
  level: "Beginner",
  status: "published",
  basis: "sourced",
  learningObjectives: [
    "Define leverage, margin, equity and notional value, and calculate them for a position.",
    "Show how leverage multiplies a percentage move in both directions.",
    "Calculate the price at which a leveraged long position reaches a maintenance margin level.",
    "Explain why a broker's close-out can realise a larger loss than planned.",
  ],
  // Cross-links are added once the linked articles are published, so no public link leads to a draft.
  prerequisites: [],
  related: [],
  publishedAt: "2026-12-19",
  revisedAt: "2026-12-19",
  revisions: [
    { date: "2026-12-14", note: "First draft for founder review." },
    { date: "2026-12-19", note: "Fact-checked and published. The ESMA source was read in full; the calculations were re-derived; an unverified textbook reference was removed." },
  ],
  sources: [
    {
      title: "ESMA adopts final product intervention measures on CFDs and binary options",
      publisher: "European Securities and Markets Authority (ESMA)",
      year: 2018,
      url: "https://www.esma.europa.eu/press-news/esma-news/esma-adopts-final-product-intervention-measures-cfds-and-binary-options",
      supports: "Retail CFD leverage limits by asset class (30:1 for major currency pairs down to 2:1 for cryptocurrencies), the close-out at 50% of minimum required margin, and negative balance protection, as set out in June 2018.",
      verification: "Read in full on the release page (dated 1 June 2018). The limits were a temporary measure. Renewals followed in 2018 and 2019 (ESMA renewal press releases). Before publication, check the current ESMA position, because the regime may have changed; state the date of the figures in the article.",
    },
  ],
  reviewedBy: "External source checked against its official page. Figures re-computed. Not reviewed by a named editor.",
};
