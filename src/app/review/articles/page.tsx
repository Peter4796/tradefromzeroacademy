import { notFound } from "next/navigation";
import Link from "next/link";
import { allArticles, reviewPreviewEnabled } from "@/lib/content/registry";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/site/page-hero";
import { Badge } from "@/components/ui/badge";

// Rendered per request so the REVIEW_PREVIEW setting is read at run time and never baked into a build.
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default function ReviewArticlesPage() {
  if (!reviewPreviewEnabled()) notFound();
  const entries = allArticles();
  return (
    <>
      <PageHero eyebrow="Founder review" title="Article review preview" description="Every article, with its status and validation result. This page is not public." />
      <Section>
        <Container className="max-w-4xl">
          <table className="w-full text-sm">
            <caption className="mb-3 text-left text-sm text-slate-600">Articles in the registry</caption>
            <thead>
              <tr className="border-b border-ivory-300 text-left text-xs uppercase tracking-wider text-slate-500">
                <th scope="col" className="py-2">Article</th>
                <th scope="col" className="py-2">Status</th>
                <th scope="col" className="py-2">Validation</th>
                <th scope="col" className="py-2">Reading time</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.meta.slug} className="border-b border-ivory-300 align-top">
                  <td className="py-3"><Link href={`/review/articles/${e.meta.slug}`} className="underline">{e.meta.title}</Link></td>
                  <td className="py-3"><Badge tone="caution">{e.meta.status}</Badge></td>
                  <td className="py-3">{e.issues.length === 0 ? <span className="text-positive">Passes checks</span> : <ul className="text-negative">{e.issues.map((i) => <li key={i}>{i}</li>)}</ul>}</td>
                  <td className="py-3">About {e.readingMinutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Container>
      </Section>
    </>
  );
}
