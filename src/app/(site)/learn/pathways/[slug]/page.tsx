import { notFound } from "next/navigation";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { PATHWAYS, getPathway } from "@/content/pathways";
import { getPublicArticle } from "@/lib/content/registry";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PATHWAYS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = getPathway(slug);
  if (!p) return {};
  return buildMetadata({ title: p.title, description: p.summary, path: `/learn/pathways/${p.slug}`, noIndex: true });
}

export default async function PathwayPage({ params }: Props) {
  const { slug } = await params;
  const pathway = getPathway(slug);
  if (!pathway) notFound();

  // Titles of unpublished articles are not shown publicly. Only published steps reveal their title.
  const steps = pathway.steps.map((s, i) => ({ index: i + 1, slug: s, article: getPublicArticle(s) }));
  const anyPublished = steps.some((s) => s.article);

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Free Academy", path: "/learn" }, { name: "Pathways", path: "/learn/pathways" }, { name: pathway.title, path: `/learn/pathways/${pathway.slug}` }]} />
      <PageHero eyebrow={`${pathway.level} pathway`} title={pathway.title} description={pathway.summary}>
        <Badge tone={anyPublished ? "positive" : "caution"}>{anyPublished ? "Some steps published" : "Steps awaiting editorial review"}</Badge>
      </PageHero>
      <Section>
        <Container className="max-w-3xl">
          <ol className="space-y-4">
            {steps.map((s) => (
              <li key={s.slug} className="flex gap-4 rounded-md border border-ivory-300 bg-ivory-50 p-5">
                <span className="font-serif text-2xl text-gold-700" aria-hidden="true">{s.index}</span>
                <div>
                  {s.article ? (
                    <Link href={`/learn/articles/${s.article.slug}`} className="font-serif text-xl text-navy-950 underline-offset-4 hover:underline">{s.article.title}</Link>
                  ) : (
                    <p className="font-serif text-xl text-slate-500">Step {s.index}: awaiting editorial review</p>
                  )}
                  <p className="mt-1 text-sm text-slate-500">{s.article ? `About ${s.article.readingMinutes} min read` : "Not yet published."}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>
    </>
  );
}
