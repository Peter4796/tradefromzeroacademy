/**
 * Validation for article metadata. Pure: no file access. Returns human-readable issues.
 * A published article with any issue is treated as unpublished by the registry, so a broken record can
 * never reach a public page, search results or the sitemap.
 */
import type { ArticleBasis, ArticleMeta, ArticleStatus, Level } from "./types";

const BASES: ArticleBasis[] = ["derivation", "sourced"];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: ArticleStatus[] = ["draft", "review", "approved", "published"];
const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];

export interface ValidationContext {
  categorySlugs: string[];
  /** Every article slug in the registry, used to check cross-references. */
  knownSlugs: string[];
}

function isRealDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function validateArticle(meta: Partial<ArticleMeta>, fileSlug: string, ctx: ValidationContext): string[] {
  const issues: string[] = [];
  const add = (msg: string) => issues.push(msg);

  if (!meta.slug || !SLUG.test(meta.slug)) add("slug must be lowercase words separated by hyphens");
  else if (meta.slug !== fileSlug) add(`slug "${meta.slug}" does not match the file name "${fileSlug}"`);
  if (!meta.title || meta.title.trim().length < 10) add("title is missing or too short");
  if (!meta.summary || meta.summary.trim().length < 40) add("summary is missing or too short");
  if (meta.summary && meta.summary.length > 320) add("summary is longer than 320 characters");
  if (!meta.categorySlug || !ctx.categorySlugs.includes(meta.categorySlug)) add(`category "${meta.categorySlug}" does not exist`);
  if (!meta.level || !LEVELS.includes(meta.level)) add("level must be Beginner, Intermediate or Advanced");
  if (!meta.status || !STATUSES.includes(meta.status)) add("status must be draft, review, approved or published");
  if (!meta.basis || !BASES.includes(meta.basis)) add("basis must be derivation or sourced");

  if (!Array.isArray(meta.learningObjectives) || meta.learningObjectives.length < 2) add("at least two learning objectives are required");
  for (const ref of [...(meta.prerequisites ?? []), ...(meta.related ?? [])]) {
    if (!ctx.knownSlugs.includes(ref)) add(`cross-reference "${ref}" does not match any article`);
    if (ref === fileSlug) add("an article cannot refer to itself");
  }

  for (const [label, value] of [
    ["publishedAt", meta.publishedAt],
    ["revisedAt", meta.revisedAt],
  ] as const) {
    if (value !== null && value !== undefined && !isRealDate(value)) add(`${label} must be a real date in YYYY-MM-DD form, or null`);
  }

  const sources = Array.isArray(meta.sources) ? meta.sources : [];
  sources.forEach((s, i) => {
    if (!s.title || !s.publisher || !s.supports) add(`source ${i + 1} needs a title, publisher and the claim it supports`);
    if (s.year !== null && (!Number.isInteger(s.year) || s.year < 1900 || s.year > 2100)) add(`source ${i + 1} has an invalid year`);
  });

  if (meta.status === "published") {
    if (!meta.publishedAt) add("a published article needs a publication date");
    // A derivation article needs no external source. A sourced article needs at least one, with its address.
    if (meta.basis === "sourced" && sources.length === 0) add("a sourced article needs at least one source");
    if (sources.some((s) => !s.url)) add("every source of a published article needs a verified address");
    if (sources.some((s) => s.year === null)) add("every source of a published article needs its year confirmed");
    if (!meta.reviewedBy) add("a published article needs a named reviewer");
    if (meta.revisedAt && meta.publishedAt && meta.revisedAt < meta.publishedAt) add("the revision date is before the publication date");
  } else if (meta.publishedAt) {
    add("only a published article can have a publication date");
  }

  return issues;
}
