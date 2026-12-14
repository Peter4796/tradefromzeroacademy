import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Strategies", robots: { index: false, follow: false } };

export default function StrategiesPage() {
  return (
    <AwaitingPhase
      title="Strategies"
      phase="Phase 4 (journal core)"
      description="Strategies, their versions and checklists are built in P4. They are not available yet."
    />
  );
}
