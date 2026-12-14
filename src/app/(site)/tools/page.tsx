import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { TOOLS } from "@/content/tools";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";

export const metadata = buildMetadata({
  title: "Free Trading Tools and Calculators",
  description: "Position size, risk-to-reward, expectancy and drawdown calculators, each with its formula and limitations stated.",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Tools", path: "/tools" }]} />
      <PageHero
        eyebrow="Trading tools"
        title="Calculators that show their working"
        description="Each tool will state its formula, its inputs, its assumptions and its limits. None of them predicts a market move."
      />
      <Section>
        <Container>
          <ul className="grid gap-px overflow-hidden rounded-lg border border-ivory-300 bg-ivory-300 md:grid-cols-2">
            {TOOLS.map((t) => (
              <li key={t.slug} className="bg-ivory-50">
                <Link href={`/tools/${t.slug}`} className="group flex h-full flex-col gap-2 p-7 hover:bg-ivory-100">
                  <span className="font-serif text-xl text-navy-950 group-hover:underline underline-offset-4">{t.title}</span>
                  <span className="text-sm leading-relaxed text-slate-500">{t.summary}</span>
                  <span className="mt-3">
                    <Badge tone="caution">In development</Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-slate-500">
            Calculators are being built and tested. Their status here reflects that, and none of them is presented as finished.
          </p>
        </Container>
      </Section>
    </>
  );
}
