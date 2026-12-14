import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Terms of service", description: "The terms that govern use of Trading From Zero Academy.", path: "/terms", noIndex: true });
export default function Page() {
  return <StatusPage title="Terms of service" description="The terms governing use of the platform, products and journal." path="/terms" breadcrumb="Terms" status="Draft. Awaiting legal review" details={["Terms will be finalised with legal review before accounts or purchases open.", "They will cover acceptable use, digital product licences and the educational, non-advisory nature of the content."]} />;
}
