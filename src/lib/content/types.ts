/**
 * Types for the educational content system.
 *
 * Status governs visibility:
 * - draft and review: visible only in the founder review preview, never in public pages, search or the sitemap.
 * - approved: reviewed and signed off, but not yet released. Also excluded from public surfaces.
 * - published: visible publicly. Requires a publication date and at least one source.
 */
export type ArticleStatus = "draft" | "review" | "approved" | "published";

export type Level = "Beginner" | "Intermediate" | "Advanced";

/**
 * How a statement should be read. Shown beside claims in articles so readers can tell a mechanism from
 * a convention, a contested hypothesis or an opinion.
 */
export type ClaimType =
  | "mechanic"
  | "definition"
  | "calculation"
  | "example"
  | "evidence"
  | "regulation"
  | "convention"
  | "theory"
  | "hypothesis"
  | "opinion";

/**
 * Claims that depend on evidence outside the article: research findings, regulatory requirements, market or
 * institutional practice. An article containing any of these must be `sourced`.
 */
export const EVIDENCE_DEPENDENT: ClaimType[] = ["evidence", "regulation", "convention"];

/**
 * - derivation: the article's claims are arithmetic, definitions, established concepts explained in original
 *   words, hypothetical examples and original diagrams. No external citation is required, and it must contain no
 *   evidence-dependent claim.
 * - sourced: the article relies on evidence, regulation or practice, and needs at least one verified source.
 */
export type ArticleBasis = "derivation" | "sourced";

export interface Reference {
  title: string;
  publisher: string;
  /** Edition or publication year. Null until the edition has been checked. */
  year: number | null;
  /** Address of the source. Null until verified. Required for publication. */
  url: string | null;
  /** What the reference supports in this article. */
  supports: string;
  /** Outstanding checks, for example "confirm edition and URL before publication". */
  verification: string;
}

export interface ArticleMeta {
  slug: string;
  title: string;
  summary: string;
  categorySlug: string;
  level: Level;
  status: ArticleStatus;
  learningObjectives: string[];
  /** Slugs of articles to read first. */
  prerequisites: string[];
  /** Slugs of related articles. */
  related: string[];
  /** ISO date (YYYY-MM-DD) of first publication, or null before publication. */
  publishedAt: string | null;
  /** ISO date of the most recent revision, or null if never revised. */
  revisedAt: string | null;
  revisions: { date: string; note: string }[];
  /** What supports the article. See ArticleBasis. */
  basis: ArticleBasis;
  sources: Reference[];
  /** Named reviewer, once a review has happened. Null until then. */
  reviewedBy: string | null;
}

export interface ArticleSummary extends ArticleMeta {
  /** Estimated reading time in minutes, computed from the article text. */
  readingMinutes: number;
  /** Second-level headings, for the table of contents. */
  headings: { id: string; text: string }[];
}
