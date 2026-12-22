import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { CATEGORIES, getCategory } from "@/content/categories";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { publicArticles } from "@/lib/content/registry";
import { ArticleFilter } from "@/components/education/article-filter";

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
    // Stays out of search engines until the category has at least one published article.
    noIndex: publicArticles().every((a) => a.categorySlug !== category.slug),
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
        <Badge tone="caution">Articles being published</Badge>
      </PageHero>
      <Section>
        <Container className="max-w-3xl">
          <h2 className="font-serif text-2xl text-navy-950">Published articles</h2>
          <div className="mt-6">
            <ArticleFilter articles={publicArticles().filter((a) => a.categorySlug === category.slug)} />
          </div>
          <p className="mt-8 text-base leading-relaxed text-slate-700">
            Articles in this category explain mechanisms and evidence first, distinguish established facts from conventions and opinion, and
            link to the calculators and journal where they help you apply the ideas. Articles appear here once they are published.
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
