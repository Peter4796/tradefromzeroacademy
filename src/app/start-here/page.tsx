import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Start Here: A Beginner Pathway", description: "A guided route through the Free Academy for complete beginners.", path: "/start-here", noIndex: true });
export default function Page() {
  return <StatusPage title="Start here" description="A guided beginner pathway through the Free Academy." path="/start-here" breadcrumb="Start here" status="Planned. Content not yet approved." details={["The pathway will order approved articles from market basics to risk management, in a sequence that builds on itself.", "It will not be published until the first articles have passed editorial review."]} />;
}
