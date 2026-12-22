import type { ClaimType } from "@/lib/content/types";

const LABEL: Record<ClaimType, string> = {
  mechanic: "Mechanism",
  definition: "Definition",
  calculation: "Calculation",
  example: "Example",
  evidence: "Evidence",
  regulation: "Regulation",
  convention: "Convention",
  theory: "Trading theory",
  hypothesis: "Hypothesis",
  opinion: "Opinion",
};

const NOTE: Record<ClaimType, string> = {
  mechanic: "How something works, following from its rules.",
  definition: "What a term means. Not a claim about the world.",
  calculation: "Arithmetic you can check by hand.",
  example: "A hypothetical case with stated numbers. It illustrates a mechanism; it is not a forecast or a real result.",
  evidence: "Supported by cited research or data. Check the source for its limits.",
  regulation: "A rule set by a regulator. It varies by jurisdiction and changes over time; check the current rule.",
  convention: "A market or industry practice. It can differ between brokers and venues.",
  theory: "A widely used idea in trading that is not established as a market mechanism. Test it before relying on it.",
  hypothesis: "A testable idea that is not established. Treat it as a question.",
  opinion: "The author's view. Not a fact, and not advice.",
};

/** Labels a statement by how it should be read. Used in educational articles. */
export function Claim({ type, children }: { type: ClaimType; children: React.ReactNode }) {
  return (
    <aside aria-label={`${LABEL[type]}: ${NOTE[type]}`} className="not-prose my-6 rounded-md border-l-4 border-gold-500 bg-ivory-50 px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">{LABEL[type]}</p>
      <div className="mt-2 text-base leading-relaxed text-navy-950">{children}</div>
      <p className="mt-2 text-xs text-slate-500">{NOTE[type]}</p>
    </aside>
  );
}
