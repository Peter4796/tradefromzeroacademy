import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { PATHWAYS } from "@/content/pathways";
import { publicArticles } from "@/lib/content/registry";

export const metadata = buildMetadata({
  title: "Learning pathways",
  description: "Ordered routes through the Free Academy, showing which steps are published and which are awaiting review.",
  path: "/learn/pathways",
});

export default function PathwaysPage() {
  const published = new Set(publicArticles().map((a) => a.slug));
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Free Academy", path: "/learn" }, { name: "Pathways", path: "/learn/pathways" }]} />
      <PageHero eyebrow="Free Academy" title="Learning pathways" description="Each pathway is an ordered set of articles. Steps that are not yet published are marked as awaiting review." />
      <Section>
        <Container className="grid gap-6 md:grid-cols-2">
          {PATHWAYS.map((p) => {
            const done = p.steps.filter((s) => published.has(s)).length;
            return (
              <Link key={p.slug} href={`/learn/pathways/${p.slug}`} className="block rounded-lg border border-ivory-300 bg-ivory-50 p-6 hover:bg-ivory-100">
                <p className="text-xs uppercase tracking-wider text-gold-700">{p.level} · {p.steps.length} steps</p>
                <h2 className="mt-2 font-serif text-2xl text-navy-950">{p.title}</h2>
                <p className="mt-2 text-sm text-slate-600">{p.summary}</p>
                <p className="mt-4 text-sm text-slate-500">{done} of {p.steps.length} steps published</p>
              </Link>
            );
          })}
        </Container>
      </Section>
    </>
  );
}
