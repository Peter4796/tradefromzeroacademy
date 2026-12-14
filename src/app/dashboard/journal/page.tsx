import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Trading journal", robots: { index: false, follow: false } };

export default function JournalPage() {
  return (
    <AwaitingPhase
      title="Trading journal"
      phase="Phase 4 (journal core)"
      description="Trade entry, the quick log, editing and history arrive with the persistent journal. The public journal demonstration on the website is not connected to your records."
    />
  );
}
