import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Trade history", robots: { index: false, follow: false } };

export default function TradesPage() {
  return (
    <AwaitingPhase
      title="Trade history"
      phase="Phase 4 (journal core)"
      description="Trade history lists your recorded trades. It depends on trade entry, which arrives in P4."
    />
  );
}
