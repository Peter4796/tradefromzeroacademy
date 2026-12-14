import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CATEGORIES } from "@/content/categories";
import { publicArticles } from "@/lib/content/registry";
import { ArticleFilter } from "@/components/education/article-filter";

export const metadata = buildMetadata({
  title: "Free Academy: Trading and Market Education",
  description:
    "A free, structured library on financial markets, trading mathematics, risk management and market structure, from beginner to advanced.",
  path: "/learn",
});

const LEVEL_ORDER = ["Beginner", "Intermediate", "Advanced"] as const;

export default function LearnPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Free Academy", path: "/learn" }]} />
      <PageHero
        eyebrow="Free Academy"
        title="Trading education that explains how markets work"
        description="Eighteen categories, arranged by topic and level. Every article will state its difficulty, its sources and when it was last reviewed. No registration is needed."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/learn/pathways">Learning pathways</ButtonLink>
          <ButtonLink href="/glossary" variant="outline">Browse the glossary</ButtonLink>
        </div>
      </PageHero>

      <Section>
        <Container>
          <h2 className="font-serif text-2xl text-navy-950">Find an article</h2>
          <div className="mt-6 mb-14">
            <ArticleFilter articles={publicArticles()} />
          </div>
          <div className="mb-10 flex flex-col gap-4 rounded-lg border border-caution/30 bg-caution-bg p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-sm leading-relaxed text-navy-950">
              <strong className="font-semibold">Publication status:</strong> articles appear here only after editorial approval. Category pages
              show their scope now, so you will not find unreviewed material in search results or lists.
            </p>
            <Badge tone="caution" className="self-start sm:self-auto">Review in progress</Badge>
          </div>

          {LEVEL_ORDER.map((level) => {
            const items = CATEGORIES.filter((c) => c.level === level);
            return (
              <div key={level} className="mb-14 last:mb-0">
                <h2 className="font-serif text-2xl text-navy-950">{level} topics</h2>
                <p className="mt-2 text-sm text-slate-500">
                  {level === "Beginner" && "Start here if you are new to markets. No prior knowledge assumed."}
                  {level === "Intermediate" && "For readers who understand the basics and want deeper mechanics and analysis."}
                  {level === "Advanced" && "Execution, strategy validation and institutional mechanics, with a critical eye."}
                </p>
                <ul className="mt-6 grid gap-px overflow-hidden rounded-lg border border-ivory-300 bg-ivory-300 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((c) => (
                    <li key={c.slug} className="bg-ivory-50">
                      <Link href={`/learn/category/${c.slug}`} className="group flex h-full flex-col gap-3 p-6 hover:bg-ivory-100">
                        <span className="font-serif text-xl leading-snug text-navy-950 group-hover:underline underline-offset-4">{c.title}</span>
                        <span className="text-sm leading-relaxed text-slate-500">{c.summary}</span>
                        <span className="mt-auto pt-2 text-xs font-medium uppercase tracking-wider text-gold-700">View category →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Container>
      </Section>

      <Section tone="paper">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="How articles are reviewed" title="Accuracy before volume" />
          </div>
          <ol className="lg:col-span-7 space-y-5 text-slate-700">
            <li><strong className="text-navy-950">Draft.</strong> Written against cited sources, with claims marked by type: mechanic, evidence, convention, hypothesis or opinion.</li>
            <li><strong className="text-navy-950">Review.</strong> Checked for factual accuracy, clarity and unsupported claims before publication.</li>
            <li><strong className="text-navy-950">Published.</strong> Shown with its publication and revision dates, and kept in our sitemap only once approved.</li>
          </ol>
        </Container>
      </Section>
    </>
  );
}
