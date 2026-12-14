import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Purchased library", robots: { index: false, follow: false } };

export default function LibraryPage() {
  return (
    <AwaitingPhase
      title="Purchased library"
      phase="a later phase (commerce)"
      description="Purchases and downloads are scheduled for a later phase. Purchasing is not active, and no product can be bought from this page."
    />
  );
}
