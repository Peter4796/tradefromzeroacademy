import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Privacy policy", description: "How Trading From Zero Academy handles personal data.", path: "/privacy", noIndex: true });
export default function Page() {
  return <StatusPage title="Privacy policy" description="How we collect, use, store and delete personal data." path="/privacy" breadcrumb="Privacy" status="Draft. Awaiting legal review" details={["The policy will be finalised with legal review before any personal data is collected on this site.", "The principles will include: collect only what is needed, keep trading records private to their owner, and allow export and deletion."]} />;
}
