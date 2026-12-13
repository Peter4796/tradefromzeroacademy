"use client";

import { useId, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { classifyOutcome, parseMoney, rMultiple, type Outcome } from "@/lib/finance/trade-metrics";
import { formatMoney, formatR } from "@/lib/format";
import { DEMO_ACCOUNT } from "@/lib/journal/demo-data";
import { cn } from "@/lib/utils";

const INSTRUMENTS = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "NAS100", "Other"];
const RULES = [
  { value: "followed", label: "Followed plan" },
  { value: "partial", label: "Partly followed" },
  { value: "violated", label: "Broke plan" },
] as const;

const OUTCOME_LABEL: Record<Outcome, { text: string; tone: "positive" | "negative" | "neutral" }> = {
  win: { text: "Win", tone: "positive" },
  loss: { text: "Loss", tone: "negative" },
  breakeven: { text: "Breakeven", tone: "neutral" },
};

/**
 * Illustrative quick-log. Nothing entered here is saved or sent anywhere.
 * It demonstrates the derived outcome and R-multiple logic the real journal uses.
 */
export function QuickLogDemo() {
  const id = useId();
  const [instrument, setInstrument] = useState("XAUUSD");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [netPnl, setNetPnl] = useState("");
  const [risk, setRisk] = useState("");
  const [rule, setRule] = useState<(typeof RULES)[number]["value"] | "">("");
  const [saved, setSaved] = useState(false);

  const pnl = parseMoney(netPnl);
  const riskValue = parseMoney(risk);
  const outcome = pnl === null ? null : classifyOutcome(pnl);
  const r = pnl === null ? null : rMultiple(pnl, riskValue);
  const canSave = pnl !== null;

  const outcomeTone = outcome ? OUTCOME_LABEL[outcome] : null;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-ivory-300 bg-ivory-100/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Quick log</CardTitle>
            <CardDescription>Five fields. Nothing else is required to save a trade.</CardDescription>
          </div>
          <Badge tone="demo">Demonstration only</Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) setSaved(true);
          }}
          onChange={() => setSaved(false)}
        >
          <div className="grid grid-cols-2 gap-4">
            <Field label="Instrument" htmlFor={`${id}-inst`}>
              <select
                id={`${id}-inst`}
                value={instrument}
                onChange={(e) => setInstrument(e.target.value)}
                className="h-11 w-full rounded-md border border-ivory-300 bg-ivory-50 px-3 text-base focus-visible:outline-2 focus-visible:outline-gold-700"
              >
                {INSTRUMENTS.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </Field>

            <Field label="Direction" htmlFor={`${id}-dir`}>
              <div id={`${id}-dir`} role="radiogroup" className="grid h-11 grid-cols-2 rounded-md border border-ivory-300 bg-ivory-50 p-1">
                {(["long", "short"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={direction === d}
                    onClick={() => setDirection(d)}
                    className={cn(
                      "rounded-[5px] text-sm font-medium capitalize transition-colors",
                      direction === d ? "bg-navy-950 text-ivory-50" : "text-navy-900 hover:bg-ivory-200/70",
                    )}
                  >
                    {d === "long" ? "Buy" : "Sell"}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Net P&L (USD)" htmlFor={`${id}-pnl`} hint="After costs. Negative for a loss.">
              <input
                id={`${id}-pnl`}
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 240 or -95"
                value={netPnl}
                onChange={(e) => setNetPnl(e.target.value)}
                className="num h-11 w-full rounded-md border border-ivory-300 bg-ivory-50 px-3 text-base placeholder:text-slate-500/70 focus-visible:outline-2 focus-visible:outline-gold-700"
              />
            </Field>
            <Field label="Initial risk (optional)" htmlFor={`${id}-risk`} hint="Leave blank if unknown.">
              <input
                id={`${id}-risk`}
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 100"
                value={risk}
                onChange={(e) => setRisk(e.target.value)}
                className="num h-11 w-full rounded-md border border-ivory-300 bg-ivory-50 px-3 text-base placeholder:text-slate-500/70 focus-visible:outline-2 focus-visible:outline-gold-700"
              />
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-navy-900">
              Plan adherence <span className="font-normal text-slate-500">(optional)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {RULES.map((opt) => (
                <label
                  key={opt.value}
                  className={cn(
                    "cursor-pointer rounded-md border px-3 py-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-700",
                    rule === opt.value ? "border-navy-950 bg-navy-950 text-ivory-50" : "border-ivory-300 bg-ivory-50 text-navy-900 hover:border-navy-950/50",
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-rule`}
                    value={opt.value}
                    checked={rule === opt.value}
                    onChange={() => setRule(opt.value)}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-3 rounded-md border border-ivory-300 bg-ivory-100 p-4 sm:grid-cols-3" aria-live="polite">
            <Derived label="Outcome" value={outcomeTone ? <span className={toneClass(outcomeTone.tone)}>{outcomeTone.text}</span> : "—"} />
            <Derived label="R-multiple" value={<span className={r && r.gt(0) ? toneClass("positive") : r && r.lt(0) ? toneClass("negative") : ""}>{formatR(r)}</span>} />
            <Derived
              label="Risk as % of balance"
              value={riskValue && riskValue.gt(0) ? `${riskValue.div(DEMO_ACCOUNT.startingBalance).mul(100).toFixed(2)}%` : "—"}
              note={`Against the sample balance of ${formatMoney(DEMO_ACCOUNT.startingBalance)}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={!canSave}
              className={cn(buttonVariants({ variant: "primary", size: "lg" }), "w-full sm:w-auto")}
            >
              Save trade
            </button>
            <p className="text-sm text-slate-500" role="status">
              {saved
                ? `Demonstration only: "${instrument}" ${formatMoney(pnl, "USD", { signed: true })} was not saved.`
                : canSave
                  ? "Preview only: nothing you enter here is stored."
                  : "Enter a net P&L to see the outcome."}
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-navy-900">
        {label}
      </label>
      {children}
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </div>
  );
}

function Derived({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="num mt-1 font-serif text-2xl text-navy-950">{value}</p>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

function toneClass(tone: "positive" | "negative" | "neutral") {
  if (tone === "positive") return "text-positive";
  if (tone === "negative") return "text-negative";
  return "text-slate-700";
}
