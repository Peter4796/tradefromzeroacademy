import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { TOOLS, getTool } from "@/content/tools";
import { StatusPage } from "@/components/site/status-page";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import {
  DrawdownForm,
  ExpectancyForm,
  PositionSizeForm,
  RiskRewardForm,
  StreakForm,
} from "@/components/calculators/forms";
import { OrderBookSimulator } from "@/components/orderbook/order-book-simulator";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  return buildMetadata({ title: tool.title, description: tool.summary, path: `/tools/${tool.slug}` });
}

const NOTES: Record<string, string> = {
  "gold-position-size": "Gold contract specifications differ between brokers and accounts. Enter yours. The example values are not a broker's terms.",
  "position-size": "Enter the contract specification for your instrument from your broker.",
  "risk-reward": "Use planned prices before entry. A plan's ratio is not evidence that it will work.",
  expectancy: "Expectancy describes a sample. It is not a forecast, and small samples are unreliable.",
  "drawdown-recovery": "Recovery arithmetic is exact. How long recovery takes is not.",
  "losing-streak-simulator": "A probability model with stated assumptions. Real trades rarely meet them exactly.",
  "order-book-simulator": "A teaching model of one small book. It is not connected to any exchange or broker and is not the complete market.",
};

function ToolBody({ slug }: { slug: string }) {
  switch (slug) {
    case "gold-position-size":
      return <PositionSizeForm preset="gold" />;
    case "position-size":
      return <PositionSizeForm preset="general" />;
    case "risk-reward":
      return <RiskRewardForm />;
    case "expectancy":
      return <ExpectancyForm />;
    case "drawdown-recovery":
      return <DrawdownForm />;
    case "losing-streak-simulator":
      return <StreakForm />;
    case "order-book-simulator":
      return <OrderBookSimulator />;
    default:
      return null;
  }
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  if (tool.status === "planned") {
    return (
      <StatusPage
        title={tool.title}
        description={tool.summary}
        path={`/tools/${tool.slug}`}
        breadcrumb="Tools"
        status="Not yet available."
        details={["This tool is not yet available."]}
      />
    );
  }

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Tools", path: "/tools" }, { name: tool.title, path: `/tools/${tool.slug}` }]} />
      <PageHero eyebrow="Free trading tool" title={tool.title} description={tool.summary}>
        <Badge tone="neutral">Educational. Free. Nothing is saved.</Badge>
      </PageHero>
      <Section>
        <Container className="max-w-3xl">
          <p className="mb-8 rounded-md border border-ivory-300 bg-ivory-50 p-4 text-sm text-slate-700">{NOTES[slug]}</p>
          <ToolBody slug={slug} />
        </Container>
      </Section>
    </>
  );
}
