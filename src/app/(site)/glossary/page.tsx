import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Trading Glossary", description: "Plain-English definitions of trading and market terms.", path: "/glossary", noIndex: true });
export default function Page() {
  return <StatusPage title="Glossary" description="Plain-English definitions of trading and market terminology." path="/glossary" breadcrumb="Glossary" status="Planned" details={["Definitions will be written and reviewed alongside the Free Academy articles that use them.", "Each term will link to the article where it is explained in full."]} />;
}
