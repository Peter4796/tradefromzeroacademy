import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Create a free account", description: "Create a free account for the Trading Journal.", path: "/sign-up", noIndex: true });
export default function Page() {
  return <StatusPage title="Create a free account" description="Free accounts will give you access to the Trading Journal, with no purchase required." path="/sign-up" breadcrumb="Create account" status="Not yet available" details={["Registration is not yet live. It will require email verification before the journal opens.", "The journal will remain free regardless of whether you buy the course or the e-book."]} />;
}
