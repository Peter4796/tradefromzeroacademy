import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Analytics", robots: { index: false, follow: false } };

export default function AnalyticsPage() {
  return (
    <AwaitingPhase
      title="Analytics"
      phase="Phase 4 (journal core)"
      description="Analytics use the calculation engine on your recorded trades. They are not shown until trades are stored in P4."
    />
  );
}
