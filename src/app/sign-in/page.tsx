import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Sign in", description: "Sign in to your Trading From Zero Academy account.", path: "/sign-in", noIndex: true });
export default function Page() {
  return <StatusPage title="Sign in" description="Account access for the journal, your library and your progress." path="/sign-in" breadcrumb="Sign in" status="Not yet available" details={["Accounts are not yet active. Authentication, email verification and password recovery are scheduled for the next phase.", "No passwords or personal details are collected on this page at the moment."]} />;
}
