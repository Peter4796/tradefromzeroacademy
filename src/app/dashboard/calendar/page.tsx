import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Trading calendar", robots: { index: false, follow: false } };

export default function CalendarPage() {
  return (
    <AwaitingPhase
      title="Trading calendar"
      phase="Phase 4 (journal core)"
      description="The calendar groups your trades by day in your chosen timezone once trades are recorded in P4."
    />
  );
}
