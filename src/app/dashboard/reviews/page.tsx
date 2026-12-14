import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Reviews", robots: { index: false, follow: false } };

export default function ReviewsPage() {
  return (
    <AwaitingPhase
      title="Reviews"
      phase="Phase 4 (journal core)"
      description="Weekly and monthly reviews are built in P4, once trades can be recorded."
    />
  );
}
