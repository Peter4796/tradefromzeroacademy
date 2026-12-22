/**
 * The article registry. The only place that decides what the public can see.
 *
 * - Public surfaces (learn pages, sitemap, search) use publicArticles(): published articles that pass validation.
 * - The founder review preview uses allArticles(), and only when REVIEW_PREVIEW=1 is set on the server.
 *   It is off by default, so a production deployment cannot expose drafts unless someone turns it on deliberately.
 */
import type { ComponentType } from "react";
import type { ArticleMeta, ArticleSummary } from "./types";
import { validateArticle } from "./validate";
import { analyseSource } from "./source";
import { CATEGORIES } from "@/content/categories";

import * as whatIsTrading from "@/content/articles/what-is-trading.mdx";
import * as howPricesForm from "@/content/articles/how-prices-form.mdx";
import * as bidAsk from "@/content/articles/bid-ask-spread-order-types.mdx";
import * as leverage from "@/content/articles/leverage-margin-liquidation-risk.mdx";
import * as positionSize from "@/content/articles/position-size-risk-management.mdx";
import * as journal from "@/content/articles/trading-journal-why-keep-one.mdx";
import * as costs from "@/content/articles/costs-spread-commission-slippage.mdx";
import * as expectancy from "@/content/articles/expectancy-and-the-trading-plan.mdx";
import * as drawdowns from "@/content/articles/drawdowns-and-recovery.mdx";
import * as compounding from "@/content/articles/compounding-and-the-arithmetic-of-returns.mdx";
import * as sampleSize from "@/content/articles/sample-size-and-why-a-few-trades-prove-little.mdx";

interface Module {
  meta: ArticleMeta;
  default: ComponentType<Record<string, unknown>>;
}

/** Each article file is listed once here. Adding a file without listing it leaves it unreachable. */
const MODULES: { file: string; mod: Module }[] = [
  { file: "what-is-trading", mod: whatIsTrading as Module },
  { file: "how-prices-form", mod: howPricesForm as Module },
  { file: "bid-ask-spread-order-types", mod: bidAsk as Module },
  { file: "leverage-margin-liquidation-risk", mod: leverage as Module },
  { file: "position-size-risk-management", mod: positionSize as Module },
  { file: "trading-journal-why-keep-one", mod: journal as Module },
  { file: "costs-spread-commission-slippage", mod: costs as Module },
  { file: "expectancy-and-the-trading-plan", mod: expectancy as Module },
  { file: "drawdowns-and-recovery", mod: drawdowns as Module },
  { file: "compounding-and-the-arithmetic-of-returns", mod: compounding as Module },
  { file: "sample-size-and-why-a-few-trades-prove-little", mod: sampleSize as Module },
];

export interface ArticleEntry {
  meta: ArticleMeta;
  Content: ComponentType<Record<string, unknown>>;
  issues: string[];
  readingMinutes: number;
  headings: { id: string; text: string }[];
}

let cache: ArticleEntry[] | null = null;

export function allArticles(): ArticleEntry[] {
  if (cache) return cache;
  const categorySlugs = CATEGORIES.map((c) => c.slug);
  const knownSlugs = MODULES.map((m) => m.mod.meta?.slug).filter((s): s is string => typeof s === "string");
  cache = MODULES.map(({ file, mod }) => {
    const issues = validateArticle(mod.meta ?? {}, file, { categorySlugs, knownSlugs });
    const analysis = analyseSource(file);
    return { meta: mod.meta, Content: mod.default, issues, ...analysis };
  });
  return cache;
}

/** Articles visible to the public: published status and no validation issues. */
export function publicArticles(): ArticleSummary[] {
  return allArticles()
    .filter((a) => a.meta.status === "published" && a.issues.length === 0)
    .map(toSummary);
}

export function getPublicArticle(slug: string): (ArticleSummary & { Content: ComponentType<Record<string, unknown>> }) | null {
  const entry = allArticles().find((a) => a.meta.slug === slug);
  if (!entry || entry.meta.status !== "published" || entry.issues.length > 0) return null;
  return { ...toSummary(entry), Content: entry.Content };
}

/** Whether the founder review preview is enabled on this server. Off unless REVIEW_PREVIEW=1. */
export function reviewPreviewEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.REVIEW_PREVIEW === "1";
}

export function getPreviewArticle(slug: string, env: NodeJS.ProcessEnv = process.env) {
  if (!reviewPreviewEnabled(env)) return null;
  return allArticles().find((a) => a.meta.slug === slug) ?? null;
}

function toSummary(entry: ArticleEntry): ArticleSummary {
  return { ...entry.meta, readingMinutes: entry.readingMinutes, headings: entry.headings };
}
