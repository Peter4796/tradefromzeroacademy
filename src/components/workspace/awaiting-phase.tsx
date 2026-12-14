import { Container } from "@/components/layout/container";

/**
 * Honest placeholder for workspace sections that are not built yet. It names the phase and never shows figures.
 */
export function AwaitingPhase({ title, phase, description }: { title: string; phase: string; description: string }) {
  return (
    <Container className="py-12 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Not yet available</p>
      <h1 className="mt-3 font-serif text-3xl text-navy-950 sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700">{description}</p>
      <p className="mt-6 rounded-md border border-ivory-300 bg-ivory-50 p-4 text-sm text-slate-700">
        This section is scheduled for <strong className="font-semibold text-navy-950">{phase}</strong>. No data is shown here
        until it is built and tested.
      </p>
    </Container>
  );
}
