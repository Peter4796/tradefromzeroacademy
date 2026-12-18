"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { SESSION_LABELS, EMOTION_LABELS, BEHAVIOUR_FLAGS } from "@/lib/journal/trade-input";
import { SESSIONS, EMOTIONAL_STATES } from "@/lib/journal/vocab";
import type { TradeState } from "@/app/actions/journal";
import { clearDraft, isLoss, parseDraft, readDraftRaw, writeDraft, withSign, type Draft } from "@/lib/journal/draft";

export interface TradeFormProps {
  mode: "create" | "edit";
  action: (prev: TradeState, formData: FormData) => Promise<TradeState>;
  accounts: { id: string; name: string; currency: string }[];
  strategies: { id: string; name: string }[];
  suggestions: string[];
  timezone: string;
  /** Initial values (strings), keyed by field name. */
  initial?: Record<string, string>;
  flags?: Partial<Record<string, string>>;
  tradeId?: string;
  version?: number;
  detailsOpen?: boolean;
}

/** "YYYY-MM-DDTHH:mm" for an instant in a zone, for datetime-local inputs. */
function localInputValue(date: Date, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>{label}</label>
      {children}
      {hint && !error ? <p id={`${id}-hint`} className={HINT}>{hint}</p> : null}
      {error ? <p id={`${id}-error`} className="mt-1 text-sm text-negative">{error}</p> : null}
    </div>
  );
}

const noop = () => () => {};
/** Fields that are never restored from a draft: the time is "now" again, and the key is per attempt. */
const NOT_RESTORED = new Set(["closedLocal", "clientRequestId"]);

export function TradeForm(props: TradeFormProps) {
  const { mode, action, accounts, strategies, suggestions, timezone, initial = {}, flags = {}, tradeId, version, detailsOpen } = props;
  const [state, formAction, pending] = useActionState(action, { status: "idle" } as TradeState);
  // True only in the browser after hydration. Browser-only values are rendered after this, so markup matches.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [requestId, setRequestId] = useState<string>(() => crypto.randomUUID());
  const [nowLocal] = useState<string>(() => localInputValue(new Date(), timezone));
  const [seen, setSeen] = useState<TradeState>(state);
  const [epoch, setEpoch] = useState(0);
  const [remember, setRemember] = useState({ accountId: initial.accountId ?? "", instrument: initial.instrument ?? "", side: initial.side ?? "buy" });
  // The saved draft is read once, after mount. `undefined` means not read yet.
  const [draft, setDraft] = useState<Draft | null | undefined>(undefined);
  const [dirty, setDirty] = useState(false);
  const [netValue, setNetValue] = useState(initial.netPnl ?? "");
  const [draftNotice, setDraftNotice] = useState(false);

  if (mounted && draft === undefined && mode === "create") {
    const restored = parseDraft(readDraftRaw());
    setDraft(restored);
    if (restored?.netPnl !== undefined) setNetValue(restored.netPnl);
  }
  if (state !== seen) {
    setSeen(state);
    if (state.status === "ok" && mode === "create") {
      clearDraft();
      setDraft(null);
      setDirty(false);
      setDraftNotice(false);
      setRequestId(crypto.randomUUID());
      setNetValue("");
      setEpoch((e) => e + 1);
    }
  }

  // Warn before leaving with an unsaved entry. A listener does not need state, so it is an effect with no setState.
  const dirtyRef = useRef(false);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useEffect(() => {
    if (mode !== "create") return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [mode]);

  const hasDraft = mode === "create" && !!draft && Object.keys(draft).length > 0;
  const value = (name: string, fallback: string | undefined) => {
    if (mode === "create" && draft && !NOT_RESTORED.has(name) && draft[name] !== undefined) return draft[name];
    return fallback ?? "";
  };
  const errors = state.fieldErrors ?? {};
  const err = (k: string) => errors[k];
  const describedBy = (k: string) => (errors[k] ? `${k}-error` : undefined);
  const loss = isLoss(netValue);
  const closedDefault = mode === "edit" ? (initial.closedLocal ?? "") : mounted ? nowLocal : "";

  function saveDraftFrom(form: HTMLFormElement) {
    if (mode !== "create") return;
    const fd = new FormData(form);
    const out: Draft = {};
    for (const [k, v] of fd.entries()) if (typeof v === "string" && !NOT_RESTORED.has(k)) out[k] = v;
    writeDraft(out);
    setDirty(true);
  }

  return (
    <form
      key={`${epoch}-${draft ? "draft" : "fresh"}`}
      action={formAction}
      aria-label={mode === "create" ? "Quick log a trade" : "Edit trade"}
      className="space-y-6"
      noValidate
      onChange={(e) => saveDraftFrom(e.currentTarget)}
      onSubmit={(e) => {
        const fd = new FormData(e.currentTarget);
        setRemember({ accountId: String(fd.get("accountId") ?? ""), instrument: String(fd.get("instrument") ?? ""), side: String(fd.get("side") ?? "buy") });
      }}
    >
      {mode === "create" && mounted ? <input type="hidden" name="clientRequestId" value={requestId} /> : null}
      {mode === "edit" ? (
        <>
          <input type="hidden" name="tradeId" value={tradeId} />
          <input type="hidden" name="version" value={version} />
        </>
      ) : null}

      {hasDraft && draftNotice === false ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-gold-700 bg-ivory-50 p-3 text-sm text-navy-950">
          <span>You have an unsaved entry from earlier on this device. It has been restored.</span>
          <button type="button" onClick={() => { clearDraft(); setDraft(null); setDraftNotice(true); setDirty(false); setEpoch((e) => e + 1); }} className="font-medium underline underline-offset-4">Discard it</button>
        </div>
      ) : null}

      {/* Quick log: the fields needed for a complete record. */}
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">Trade essentials</legend>
        <Field id="accountId" label="Trading account" error={err("accountId")}>
          <select id="accountId" name="accountId" defaultValue={value("accountId", remember.accountId || accounts[0]?.id)} required className={INPUT} aria-invalid={!!err("accountId")} aria-describedby={describedBy("accountId")}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
            ))}
          </select>
        </Field>
        <Field id="instrument" label="Instrument" error={err("instrument")} hint="Choose a recent one or type a new symbol.">
          <input id="instrument" name="instrument" list="instrument-suggestions" defaultValue={value("instrument", remember.instrument)} required maxLength={20} autoComplete="off" autoCapitalize="characters" className={`${INPUT} uppercase`} aria-invalid={!!err("instrument")} aria-describedby={describedBy("instrument") ?? "instrument-hint"} />
          <datalist id="instrument-suggestions">
            {suggestions.map((s) => <option key={s} value={s} />)}
          </datalist>
        </Field>
        <div>
          <span className={LABEL}>Direction</span>
          <div role="radiogroup" aria-label="Direction" className="mt-1 grid grid-cols-2 gap-2">
            {[{ v: "buy", l: "Buy (long)" }, { v: "sell", l: "Sell (short)" }].map((o) => (
              <label key={o.v} className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-navy-950 has-[:checked]:border-navy-950 has-[:checked]:bg-navy-950 has-[:checked]:text-ivory-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-700">
                <input type="radio" name="side" value={o.v} defaultChecked={value("side", remember.side) === o.v} className="sr-only" />
                {o.l}
              </label>
            ))}
          </div>
          {err("side") ? <p className="mt-1 text-sm text-negative">{err("side")}</p> : null}
        </div>
        <Field id="closedLocal" label="Closed on" error={err("closedLocal")} hint={`Local time in ${timezone}. Change the zone in Settings.`}>
          <input key={`${epoch}-${closedDefault}`} id="closedLocal" name="closedLocal" type="datetime-local" defaultValue={closedDefault} required className={INPUT} aria-invalid={!!err("closedLocal")} aria-describedby={describedBy("closedLocal") ?? "closedLocal-hint"} />
        </Field>
        <div>
          <span className={LABEL}>Result</span>
          <div role="radiogroup" aria-label="Profit or loss" className="mt-1 grid grid-cols-2 gap-2">
            {[{ v: false, l: "Profit" }, { v: true, l: "Loss" }].map((o) => (
              <label key={o.l} className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-navy-950 has-[:checked]:border-navy-950 has-[:checked]:bg-navy-950 has-[:checked]:text-ivory-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-700">
                <input
                  type="radio"
                  name="resultSign"
                  value={o.l}
                  checked={loss === o.v}
                  onChange={() => setNetValue((cur) => withSign(cur, o.v))}
                  className="sr-only"
                />
                {o.l}
              </label>
            ))}
          </div>
        </div>
        <Field id="netPnl" label="Net P&L (account currency)" error={err("netPnl")} hint="Enter the amount after commission, fees and swap. Costs are not subtracted again.">
          <input
            id="netPnl"
            name="netPnl"
            inputMode="decimal"
            enterKeyHint="done"
            required
            autoComplete="off"
            value={netValue}
            onChange={(e) => setNetValue(e.target.value)}
            className={INPUT}
            aria-invalid={!!err("netPnl")}
            aria-describedby={describedBy("netPnl") ?? "netPnl-hint"}
          />
        </Field>
      </fieldset>

      <details className="rounded-md border border-ivory-300 bg-white p-4" open={detailsOpen}>
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-navy-950">Optional details</summary>
        <div className="mt-5 space-y-6">
          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="font-serif text-base text-navy-950">Prices, size and risk</legend>
            <Field id="openedLocal" label="Opened on" error={err("openedLocal")}>
              <input id="openedLocal" name="openedLocal" type="datetime-local" defaultValue={value("openedLocal", initial.openedLocal)} className={INPUT} />
            </Field>
            <Field id="grossPnl" label="Gross P&L" error={err("grossPnl")} hint="Before costs. Net P&L is the figure you enter above.">
              <input id="grossPnl" name="grossPnl" inputMode="decimal" defaultValue={value("grossPnl", initial.grossPnl)} className={INPUT} />
            </Field>
            <Field id="commission" label="Commission" error={err("commission")}><input id="commission" name="commission" inputMode="decimal" defaultValue={value("commission", initial.commission)} className={INPUT} /></Field>
            <Field id="swap" label="Swap (signed)" error={err("swap")} hint="Negative if you paid it."><input id="swap" name="swap" inputMode="decimal" defaultValue={value("swap", initial.swap)} className={INPUT} /></Field>
            <Field id="otherCosts" label="Other costs" error={err("otherCosts")}><input id="otherCosts" name="otherCosts" inputMode="decimal" defaultValue={value("otherCosts", initial.otherCosts)} className={INPUT} /></Field>
            <Field id="entryPrice" label="Entry price" error={err("entryPrice")}><input id="entryPrice" name="entryPrice" inputMode="decimal" defaultValue={value("entryPrice", initial.entryPrice)} className={INPUT} /></Field>
            <Field id="exitPrice" label="Exit price" error={err("exitPrice")}><input id="exitPrice" name="exitPrice" inputMode="decimal" defaultValue={value("exitPrice", initial.exitPrice)} className={INPUT} /></Field>
            <Field id="quantity" label="Position size" error={err("quantity")}><input id="quantity" name="quantity" inputMode="decimal" defaultValue={value("quantity", initial.quantity)} className={INPUT} /></Field>
            <Field id="stopPrice" label="Stop-loss price" error={err("stopPrice")}><input id="stopPrice" name="stopPrice" inputMode="decimal" defaultValue={value("stopPrice", initial.stopPrice)} className={INPUT} /></Field>
            <Field id="takePrice" label="Take-profit price" error={err("takePrice")}><input id="takePrice" name="takePrice" inputMode="decimal" defaultValue={value("takePrice", initial.takePrice)} className={INPUT} /></Field>
            <Field id="plannedRisk" label="Planned risk (money)" error={err("plannedRisk")} hint="Enter only if you planned it. Unknown risk gives no R-multiple.">
              <input id="plannedRisk" name="plannedRisk" inputMode="decimal" defaultValue={value("plannedRisk", initial.plannedRisk)} className={INPUT} />
            </Field>
          </fieldset>

          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="font-serif text-base text-navy-950">Context and plan</legend>
            <Field id="strategyId" label="Strategy" error={err("strategyId")}>
              <select id="strategyId" name="strategyId" defaultValue={value("strategyId", initial.strategyId)} className={INPUT}>
                <option value="">Not set</option>
                {strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field id="session" label="Session" error={err("session")}>
              <select id="session" name="session" defaultValue={value("session", initial.session)} className={INPUT}>
                <option value="">Not set</option>
                {SESSIONS.map((s) => <option key={s} value={s}>{SESSION_LABELS[s]}</option>)}
              </select>
            </Field>
            <Field id="timeframe" label="Timeframe" error={err("timeframe")} hint="For example 5m, 1h or daily.">
              <input id="timeframe" name="timeframe" maxLength={12} defaultValue={value("timeframe", initial.timeframe)} className={INPUT} />
            </Field>
            <Field id="emotionalState" label="How you felt" error={err("emotionalState")}>
              <select id="emotionalState" name="emotionalState" defaultValue={value("emotionalState", initial.emotionalState)} className={INPUT}>
                <option value="">Not recorded</option>
                {EMOTIONAL_STATES.map((e) => <option key={e} value={e}>{EMOTION_LABELS[e]}</option>)}
              </select>
            </Field>
            <Field id="planFollowed" label="Did you follow your plan?" error={err("planFollowed")}>
              <select id="planFollowed" name="planFollowed" defaultValue={value("planFollowed", initial.planFollowed)} className={INPUT}>
                <option value="">Not assessed</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </Field>
            <Field id="tags" label="Tags" error={err("tags")} hint="Comma separated, up to 10. Letters, digits, spaces or hyphens.">
              <input id="tags" name="tags" maxLength={200} defaultValue={value("tags", initial.tags)} className={INPUT} />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="font-serif text-base text-navy-950">Behaviour (optional, no judgement)</legend>
            <p className="text-sm text-slate-700 sm:col-span-2">Each choice can stay blank. These notes help you notice patterns; they do not score you.</p>
            {BEHAVIOUR_FLAGS.map((f) => (
              <Field key={f.key} id={`flag_${f.key}`} label={f.label}>
                <select id={`flag_${f.key}`} name={`flag_${f.key}`} defaultValue={value(`flag_${f.key}`, flags[f.key] ?? "")} className={INPUT}>
                  <option value="">Not recorded</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </Field>
            ))}
          </fieldset>

          <fieldset className="grid gap-5">
            <legend className="sr-only">Reflection</legend>
            <Field id="mistakes" label="Mistakes" error={err("mistakes")}>
              <textarea id="mistakes" name="mistakes" rows={2} maxLength={1000} defaultValue={value("mistakes", initial.mistakes)} className={INPUT} />
            </Field>
            <Field id="lessons" label="Lessons" error={err("lessons")}>
              <textarea id="lessons" name="lessons" rows={2} maxLength={1000} defaultValue={value("lessons", initial.lessons)} className={INPUT} />
            </Field>
            <Field id="notes" label="Notes" error={err("notes")}>
              <textarea id="notes" name="notes" rows={3} maxLength={1000} defaultValue={value("notes", initial.notes)} className={INPUT} />
            </Field>
          </fieldset>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending || !mounted} className="min-h-11 rounded-md bg-navy-950 px-5 py-2.5 text-sm font-medium text-ivory-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700 disabled:opacity-60">
          {pending ? "Saving" : mode === "create" ? "Save trade" : "Save changes"}
        </button>
        {mode === "create" && dirty ? <span className="text-xs text-slate-700">Draft kept on this device until you save.</span> : null}
      </div>
      <div role="status" aria-live="polite" className={state.status === "error" ? "text-sm text-negative" : "text-sm text-slate-700"}>
        {state.message ?? ""}
        {state.status === "ok" && state.duplicate ? " Nothing new was added." : ""}
        {state.status === "ok" && state.tradeId && mode === "create" ? (
          <span className="ml-2 inline-flex flex-wrap gap-3">
            <Link href={`/dashboard/trades/${state.tradeId}#screenshots`} className="font-medium text-navy-950 underline underline-offset-4">Add a screenshot</Link>
            <Link href="/dashboard/trades" className="font-medium text-navy-950 underline underline-offset-4">View history</Link>
          </span>
        ) : null}
      </div>
      {state.status === "error" && Object.keys(errors).length > 0 ? (
        <p className="text-sm text-negative">Check the highlighted fields.</p>
      ) : null}
    </form>
  );
}
