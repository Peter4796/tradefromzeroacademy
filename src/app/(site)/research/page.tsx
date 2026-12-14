import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Research", description: "Research and market education.", path: "/research", noIndex: true });
export default function Page() {
  return <StatusPage title="Research" description="Market education that explains evidence and method." path="/research" breadcrumb="Research" status="Planned" details={["This section will hold longer research notes that explain methods, data sources and limitations.", "No research has been published yet, so none is listed."]} />;
}
