import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { TOOLS, getTool } from "@/content/tools";
import { StatusPage } from "@/components/site/status-page";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  return buildMetadata({ title: tool.title, description: tool.summary, path: `/tools/${tool.slug}`, noIndex: true });
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  return (
    <StatusPage
      title={tool.title}
      description={tool.summary}
      path={`/tools/${tool.slug}`}
      breadcrumb="Tools"
      status="In development. Not yet available."
      details={[
        "This calculator is not yet available. The page exists so that its status is clear.",
        "When it launches, it will show its formula, every assumption it makes and the limits of what it can tell you.",
        "Calculators are educational. They do not forecast prices or recommend positions.",
      ]}
    />
  );
}
