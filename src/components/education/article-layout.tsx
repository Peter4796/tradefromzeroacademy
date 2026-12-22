import Link from "next/link";
import type { ComponentType } from "react";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Container, Section } from "@/components/layout/container";
import { getCategory } from "@/content/categories";
import { PATHWAYS } from "@/content/pathways";
import type { ArticleSummary } from "@/lib/content/types";

/**
 * Shared layout for an educational article. Used by public pages and by the founder preview, which adds a
 * clearly marked banner and never appears publicly.
 */
export function ArticleLayout({
  article,
  Content,
  preview = false,
  related = [],
}: {
  article: ArticleSummary;
  Content: ComponentType<Record<string, unknown>>;
  preview?: boolean;
  related?: { slug: string; title: string }[];
}) {
  const category = getCategory(article.categorySlug);
  const pathway = PATHWAYS.find((p) => p.steps.includes(article.slug));
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Free Academy", path: "/learn" },
          ...(category ? [{ name: category.title, path: `/learn/category/${category.slug}` }] : []),
          { name: article.title, path: preview ? `/review/articles/${article.slug}` : `/learn/articles/${article.slug}` },
        ]}
      />
      {preview && (
        <div role="note" className="border-b border-negative/30 bg-negative-bg px-4 py-3 text-center text-sm text-negative">
          <strong className="font-semibold">Founder review preview. Not published. Do not link or share.</strong> Status: {article.status}.
        </div>
      )}
      <section className="border-b border-ivory-300 bg-ivory-50">
        <Container className="py-12 sm:py-16">
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-gold-700">
            <span>{article.level}</span>
            <span aria-hidden="true">·</span>
            <span>{category?.title}</span>
            <span aria-hidden="true">·</span>
            <span>About {article.readingMinutes} min read</span>
          </div>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-[1.15] text-navy-950 sm:text-5xl">{article.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">{article.summary}</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-500">
            <div><dt className="inline">Published: </dt><dd className="inline">{article.publishedAt ?? "not yet published"}</dd></div>
            <div><dt className="inline">Last revised: </dt><dd className="inline">{article.revisedAt ?? "not revised"}</dd></div>
            <div><dt className="inline">Verification: </dt><dd className="inline">{article.reviewedBy ?? "not yet verified"}</dd></div>
          </dl>
          {pathway && (
            <p className="mt-4 text-sm">
              Part of the{" "}
              <Link href={`/learn/pathways/${pathway.slug}`} className="font-medium text-navy-950 underline underline-offset-4">
                {pathway.title}
              </Link>{" "}
              pathway.
            </p>
          )}
        </Container>
      </section>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12">
          <aside aria-label="In this article" className="lg:col-span-3">
            <div className="lg:sticky lg:top-24">
              <p className="text-sm font-semibold text-navy-950">In this article</p>
              <ol className="mt-3 space-y-2 text-sm text-slate-600">
                {article.headings.map((h) => (
                  <li key={h.id}><a href={`#${h.id}`} className="hover:text-navy-950 hover:underline">{h.text}</a></li>
                ))}
              </ol>
              <p className="mt-8 text-sm font-semibold text-navy-950">Learning objectives</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                {article.learningObjectives.map((o) => <li key={o}>{o}</li>)}
              </ul>
            </div>
          </aside>

          <article className="prose-editorial lg:col-span-9">
            <Content />

            <h2 id="sources">{article.sources.length > 0 ? "Sources" : "Basis"}</h2>
            {article.sources.length > 0 ? (
              <p>Each source is listed with what it supports. Where an address or edition is not yet confirmed, this is stated.</p>
            ) : (
              <p>This article cites no external source. Its claims are definitions, arithmetic and stated models with hypothetical numbers, and each assumption is written out in the text. It makes no claim about market data or research findings.</p>
            )}
            {article.sources.length > 0 && <ol className="not-prose mt-4 space-y-4 text-sm">
              {article.sources.map((s) => (
                <li key={s.title} className="rounded-md border border-ivory-300 bg-ivory-50 p-4">
                  <p className="font-medium text-navy-950">{s.title}</p>
                  <p className="text-slate-600">{s.publisher}{s.year ? `, ${s.year}` : ", edition to be confirmed"}</p>
                  <p className="mt-2 text-slate-600"><span className="font-medium">Supports:</span> {s.supports}</p>
                  {s.url ? (
                    <p className="mt-1"><a className="underline" href={s.url} rel="noopener noreferrer">{s.url}</a></p>
                  ) : (
                    <p className="mt-1 text-caution">Address not yet confirmed.</p>
                  )}
                </li>
              ))}
            </ol>}

            {related.length > 0 && (
              <>
                <h2 id="related">Related learning</h2>
                <ul>
                  {related.map((r) => (
                    <li key={r.slug}><Link href={`/learn/articles/${r.slug}`}>{r.title}</Link></li>
                  ))}
                </ul>
              </>
            )}

            <p className="not-prose mt-12 rounded-md border border-caution/30 bg-caution-bg p-4 text-sm text-navy-950">
              This article is educational. It is not personal financial advice, and it does not recommend any product, broker or trade. Trading
              carries a risk of loss.
            </p>
          </article>
        </Container>
      </Section>
    </>
  );
}
