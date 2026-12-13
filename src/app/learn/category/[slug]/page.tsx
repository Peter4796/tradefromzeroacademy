import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { CATEGORIES, getCategory } from "@/content/categories";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) return {};
  return buildMetadata({
    title: `${category.title}: Free Trading Education`,
    description: category.summary,
    path: `/learn/category/${category.slug}`,
    // No approved article exists yet, so the category stays out of search until it does.
    noIndex: true,
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Free Academy", path: "/learn" },
          { name: category.title, path: `/learn/category/${category.slug}` },
        ]}
      />
      <PageHero eyebrow={`${category.level} · Free Academy`} title={category.title} description={category.summary}>
        <Badge tone="caution">Articles in editorial review</Badge>
      </PageHero>
      <Section>
        <Container className="max-w-3xl">
          <h2 className="font-serif text-2xl text-navy-950">What this category will cover</h2>
          <p className="mt-4 text-base leading-relaxed text-slate-700">
            Articles in this category will explain mechanisms and evidence first, distinguish established facts from conventions and
            opinion, and link to the calculators and journal tools where they help you apply the ideas.
          </p>
          <p className="mt-4 text-base leading-relaxed text-slate-700">
            This page will list approved articles once they have been reviewed. Until then, it lists nothing, so unfinished material
            never reaches readers or search engines.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/learn" variant="outline">Back to the Free Academy</ButtonLink>
            <ButtonLink href="/journal">Explore the trading journal</ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
