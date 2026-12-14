"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { classifyOutcome, parseMoney, rMultiple, type Outcome } from "@/lib/finance/trade-metrics";
import { formatMoney, formatR } from "@/lib/format";
import { buildJournalAnalytics } from "@/lib/journal/analytics";
import { DEMO_ACCOUNT, DEMO_TRADES, type DemoTrade, type RuleAdherence } from "@/lib/journal/demo-data";
import { cn } from "@/lib/utils";
import { BalanceChart } from "./balance-chart";
import { CalendarPreview } from "./calendar-preview";
import { GroupTable, KpiGrid, RiskPanel } from "./analytics-panels";

const INSTRUMENTS = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "NAS100", "Other"];
const STRATEGIES = ["Unassigned", "Trend pullback", "Range fade", "Breakout retest"];
const DEMO_DATE = "2026-12-12";
const RULES: { value: Exclude<RuleAdherence, "not_assessed">; label: string }[] = [
  { value: "followed", label: "Followed plan" },
  { value: "partial", label: "Partly" },
  { value: "violated", label: "Broke plan" },
];

type WorkspaceTrade = DemoTrade & { source: "sample" | "yours" };

const OUTCOME: Record<Outcome, { text: string; tone: string }> = {
  win: { text: "Win", tone: "text-positive" },
  loss: { text: "Loss", tone: "text-negative" },
  breakeven: { text: "Breakeven", tone: "text-slate-700" },
};

/**
 * Interactive journal demonstration. Visitors add fictional trades and see every
 * figure update. Nothing is saved: state lives in this page only and resets on reload.
 */
export function JournalWorkspace() {
  const uid = useId();
  const pnlRef = useRef<HTMLInputElement>(null);
  const [trades, setTrades] = useState<WorkspaceTrade[]>(() => DEMO_TRADES.map((t) => ({ ...t, source: "sample" as const })));
  const [instrument, setInstrument] = useState("XAUUSD");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [netPnl, setNetPnl] = useState("");
  const [risk, setRisk] = useState("");
  const [rule, setRule] = useState<Exclude<RuleAdherence, "not_assessed"> | "">("");
  const [strategy, setStrategy] = useState("Unassigned");
  const [date, setDate] = useState(DEMO_DATE);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nextId, setNextId] = useState(1);

  const pnl = parseMoney(netPnl);
  const riskValue = parseMoney(risk);
  const preview = pnl === null ? null : { outcome: classifyOutcome(pnl), r: rMultiple(pnl, riskValue) };

  // Calendar days default to UTC so the server and first client render match. The browser's own timezone is
  // detected after mount and can be chosen. Nothing about the timezone is stored.
  const browserZone = useSyncExternalStore(
    () => () => {},
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    () => null,
  );
  const [useBrowserZone, setUseBrowserZone] = useState(false);
  const zone = useBrowserZone && browserZone ? browserZone : "UTC";

  const analytics = buildJournalAnalytics(trades, DEMO_ACCOUNT.startingBalance, { timeZone: zone });
  const yours = trades.filter((t) => t.source === "yours").length;
  const recent = [...trades].sort((a, b) => (a.closedAt < b.closedAt ? 1 : -1)).slice(0, 8);

  function addTrade(e: React.FormEvent) {
    e.preventDefault();
    if (pnl === null) {
      setError("Enter the net P&L as a number, for example 240 or -95.");
      pnlRef.current?.focus();
      return;
    }
    if (riskValue !== null && riskValue.lte(0)) {
      setError("Initial risk must be greater than zero, or left blank if unknown.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("Enter the trade date.");
      return;
    }
    const id = `y${nextId}`;
    setNextId((n) => n + 1);
    setTrades((prev) => [
      ...prev,
      {
        id,
        instrument,
        direction,
        netPnl: pnl.toString(),
        initialRisk: riskValue && riskValue.gt(0) ? riskValue.toString() : null,
        closedAt: `${date}T12:00:00Z`,
        rule: rule || "not_assessed",
        strategy,
        source: "yours",
      },
    ]);
    setError(null);
    setNotice(`Added ${formatMoney(pnl, "USD", { signed: true })} to this demonstration. It is not saved.`);
    // Keep instrument, direction and strategy for the next trade; clear the outcome fields.
    setNetPnl("");
    setRisk("");
    setRule("");
    pnlRef.current?.focus();
  }

  function removeTrade(id: string) {
    setTrades((prev) => prev.filter((t) => t.id !== id));
    setNotice("Demonstration trade removed.");
  }

  function reset() {
    setTrades(DEMO_TRADES.map((t) => ({ ...t, source: "sample" as const })));
    setNotice("Reset to the sample trades.");
    setError(null);
  }

  const monthLabel = analytics.calendarMonth
    ? new Date(Date.UTC(analytics.calendarMonth.year, analytics.calendarMonth.month, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <div id="workspace" className="scroll-mt-24 space-y-8">
      <div role="note" className="flex flex-col gap-2 rounded-lg border border-dashed border-gold-700/50 bg-gold-100/60 p-4 text-sm leading-relaxed text-navy-950 sm:flex-row sm:items-center sm:justify-between">
        <p>
          <strong className="font-semibold">Demonstration.</strong> The sample account is fictional. Trades you add here are
          <strong className="font-semibold"> not saved</strong>: they exist only on this page until you reload.
        </p>
        <span className="shrink-0 text-xs font-medium uppercase tracking-wider text-gold-700">No account needed</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick log */}
        <Card className="lg:col-span-5 lg:self-start">
          <CardHeader>
            <CardTitle>Quick log</CardTitle>
            <CardDescription>Only the net P&amp;L is required. Everything else is optional.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-5" onSubmit={addTrade} noValidate>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`${uid}-inst`} className="text-sm font-medium text-navy-900">Instrument</label>
                  <select id={`${uid}-inst`} value={instrument} onChange={(e) => setInstrument(e.target.value)} className="h-11 rounded-md border border-ivory-300 bg-ivory-50 px-3 text-base">
                    {INSTRUMENTS.map((i) => <option key={i}>{i}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-navy-900">Direction</span>
                  <div className="grid h-11 grid-cols-2 gap-1 rounded-md border border-ivory-300 bg-ivory-50 p-1" role="group" aria-label="Direction">
                    {(["long", "short"] as const).map((d) => (
                      <button key={d} type="button" aria-pressed={direction === d} onClick={() => setDirection(d)}
                        className={cn("rounded-[5px] text-sm font-medium transition-colors", direction === d ? "bg-navy-950 text-ivory-50" : "text-navy-900 hover:bg-ivory-200/70")}>
                        {d === "long" ? "Buy" : "Sell"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`${uid}-pnl`} className="text-sm font-medium text-navy-900">Net P&amp;L (USD)</label>
                  <input ref={pnlRef} id={`${uid}-pnl`} inputMode="decimal" autoComplete="off" placeholder="240 or -95" value={netPnl}
                    aria-invalid={error && pnl === null ? true : undefined}
                    onChange={(e) => { setNetPnl(e.target.value); setError(null); }}
                    className="num h-11 rounded-md border border-ivory-300 bg-ivory-50 px-3 text-base placeholder:text-slate-500/70" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`${uid}-risk`} className="text-sm font-medium text-navy-900">Risk <span className="font-normal text-slate-500">(optional)</span></label>
                  <input id={`${uid}-risk`} inputMode="decimal" autoComplete="off" placeholder="100" value={risk}
                    onChange={(e) => setRisk(e.target.value)}
                    className="num h-11 rounded-md border border-ivory-300 bg-ivory-50 px-3 text-base placeholder:text-slate-500/70" />
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-navy-900">Plan <span className="font-normal text-slate-500">(optional)</span></legend>
                <div className="grid grid-cols-3 gap-2">
                  {RULES.map((opt) => (
                    <label key={opt.value} className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-2 text-center text-sm leading-tight transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold-700",
                      rule === opt.value ? "border-navy-950 bg-navy-950 text-ivory-50" : "border-ivory-300 bg-ivory-50 text-navy-900 hover:border-navy-950/50")}>
                      <input type="radio" name={`${uid}-rule`} value={opt.value} checked={rule === opt.value} onChange={() => setRule(opt.value)} className="sr-only" />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <details className="group rounded-md border border-ivory-300 bg-ivory-100/60 p-4">
                <summary className="cursor-pointer list-none text-sm font-medium text-navy-900 [&::-webkit-details-marker]:hidden">
                  <span className="underline underline-offset-4">More details</span> <span className="font-normal text-slate-500">(strategy and date)</span>
                </summary>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${uid}-strat`} className="text-sm font-medium text-navy-900">Strategy</label>
                    <select id={`${uid}-strat`} value={strategy} onChange={(e) => setStrategy(e.target.value)} className="h-11 rounded-md border border-ivory-300 bg-ivory-50 px-3 text-sm">
                      {STRATEGIES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${uid}-date`} className="text-sm font-medium text-navy-900">Trade date</label>
                    <input id={`${uid}-date`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="num h-11 rounded-md border border-ivory-300 bg-ivory-50 px-3 text-sm" />
                  </div>
                </div>
              </details>

              <div className="grid grid-cols-3 gap-3 rounded-md border border-ivory-300 bg-ivory-100 p-4" aria-live="polite">
                <Derived label="Outcome">
                  {preview ? <span className={OUTCOME[preview.outcome].tone}>{OUTCOME[preview.outcome].text}</span> : "—"}
                </Derived>
                <Derived label="R-multiple">
                  <span className={preview?.r ? (preview.r.gt(0) ? "text-positive" : "text-negative") : undefined}>{formatR(preview?.r)}</span>
                </Derived>
                <Derived label="Of balance">
                  {riskValue && riskValue.gt(0) ? `${riskValue.div(DEMO_ACCOUNT.startingBalance).mul(100).toFixed(2)}%` : "—"}
                </Derived>
              </div>

              {error && <p role="alert" className="text-sm font-medium text-negative">{error}</p>}

              <div className="flex flex-col gap-3">
                <button type="submit" className={cn(buttonVariants({ variant: "primary", size: "lg" }), "w-full")}>
                  Add to demonstration
                </button>
                <p role="status" className="text-sm text-slate-500">
                  {notice ?? "Press Enter to add. The form keeps the instrument and strategy for your next trade."}
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Live analytics */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="demo">Sample account + {yours} yours</Badge>
              <span className="text-sm text-slate-500">{DEMO_ACCOUNT.name}</span>
            </div>
            <div className="flex w-full min-w-0 flex-wrap items-center gap-3 sm:w-auto">
              <label className="flex min-w-0 max-w-full items-center gap-2 text-sm text-slate-700">
                Calendar days in
                <select
                  value={useBrowserZone && browserZone ? "browser" : "utc"}
                  onChange={(e) => setUseBrowserZone(e.target.value === "browser")}
                  className="min-w-0 max-w-full rounded-md border border-ivory-300 bg-white px-2 py-1 text-sm"
                >
                  <option value="utc">UTC</option>
                  {browserZone && <option value="browser">Your timezone ({browserZone})</option>}
                </select>
              </label>
              <button type="button" onClick={reset} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-slate-700")}>
                Reset to sample
              </button>
            </div>
          </div>
          <KpiGrid a={analytics} columns={2} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Realized balance</CardTitle>
            <CardDescription>Starting balance plus closed trades. Open trades are never included.</CardDescription>
          </CardHeader>
          <CardContent>
            <BalanceChart data={analytics.curve} ariaLabel={`Realized balance from ${formatMoney(analytics.startingBalance)} to ${formatMoney(analytics.realizedBalance)} across ${analytics.summary.totalTrades} trades.`} />
          </CardContent>
        </Card>
        <div className="lg:col-span-5">
          <RiskPanel a={analytics} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardContent className="p-6">
            {analytics.calendarMonth ? (
              <CalendarPreview year={analytics.calendarMonth.year} month={analytics.calendarMonth.month} dailyPnl={analytics.byDay} />
            ) : (
              <p className="text-sm text-slate-500">No trades yet. The calendar fills as trades are added.</p>
            )}
            {monthLabel && <p className="sr-only">Showing {monthLabel}.</p>}
          </CardContent>
        </Card>
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Discipline</CardTitle>
            <CardDescription>
              Outcomes grouped by plan adherence. Descriptive only: a single good or bad trade says little, and these groups are small.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GroupTable rows={analytics.adherence} keyLabel="Plan" empty="Record plan adherence on a trade to see this breakdown." />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Strategy analysis</CardTitle>
            <CardDescription>Performance by the strategy tag on each trade.</CardDescription>
          </CardHeader>
          <CardContent>
            <GroupTable rows={analytics.strategies} keyLabel="Strategy" empty="No trades." />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Instruments</CardTitle>
            <CardDescription>Sample sizes are shown. Small samples support few conclusions.</CardDescription>
          </CardHeader>
          <CardContent>
            <GroupTable rows={analytics.instruments} keyLabel="Instrument" empty="No trades." />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Trade log</CardTitle>
          <CardDescription>Most recent first. Trades marked “yours” were added in this demonstration.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-ivory-200">
            {recent.map((t) => {
              const r = rMultiple(t.netPnl, t.initialRisk);
              const o = classifyOutcome(t.netPnl);
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="num w-24 text-slate-500">{t.closedAt.slice(0, 10)}</span>
                  <span className="w-20 font-medium text-navy-950">{t.instrument}</span>
                  <span className="w-12 text-slate-500">{t.direction === "long" ? "Buy" : "Sell"}</span>
                  <span className={cn("num w-24 font-medium", OUTCOME[o].tone)}>{formatMoney(t.netPnl, "USD", { signed: true })}</span>
                  <span className="num w-16 text-slate-700">{formatR(r)}</span>
                  <span className="flex-1 text-slate-500">{t.strategy}</span>
                  <Badge tone={t.source === "yours" ? "gold" : "neutral"}>{t.source === "yours" ? "Yours" : "Sample"}</Badge>
                  {t.source === "yours" && (
                    <button type="button" onClick={() => removeTrade(t.id)} className="text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-navy-950">
                      Remove<span className="sr-only"> trade {t.id}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function Derived({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="num mt-1 truncate font-serif text-xl text-navy-950 sm:text-2xl">{children}</p>
    </div>
  );
}
