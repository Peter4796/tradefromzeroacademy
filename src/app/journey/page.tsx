import { buildMetadata } from "@/lib/seo";
import { StatusPage } from "@/components/site/status-page";
export const metadata = buildMetadata({ title: "Founder's Journey", description: "The founder's trading journey, told without embellishment.", path: "/journey", noIndex: true });
export default function Page() {
  return <StatusPage title="Founder's journey" description="The founder's history, credentials and lessons, verified before publication." path="/journey" breadcrumb="Founder's journey" status="Awaiting verified content" details={["We will publish only credentials and results that can be substantiated.", "Nothing here will be presented as a performance record unless it is documented."]} />;
}
