import { AwaitingPhase } from "@/components/workspace/awaiting-phase";

export const metadata = { title: "Learning", robots: { index: false, follow: false } };

export default function LearningPage() {
  return (
    <AwaitingPhase
      title="Learning"
      phase="a later phase (education progress)"
      description="Course progress and quiz attempts are scheduled for a later phase, after lesson content is approved. The public articles remain available on the website."
    />
  );
}
