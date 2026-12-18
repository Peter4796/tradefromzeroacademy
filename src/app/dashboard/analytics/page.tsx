import Link from "next/link";
import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { Tile, fmt, fmtPct, BreakdownTable } from "@/components/journal/stat-table";
import { closedTradesForAccount } from "@/lib/journal/trades-service";
import { listCashFlows } from "@/lib/accounts/service";
import { dashboardStats, sessionBreakdown, instrumentBreakdown, strategyBreakdown, adherenceBreakdown, weekdayBreakdown, flagBreakdown, MIN_SAMPLE } from "@/lib/journal/stats";
import { BEHAVIOUR_FLAGS, SESSION_LABELS, type FlagKey } from "@/lib/journal/trade-input";
import { journalContext } from "@/lib/journal/page-context";
import { TZ_COOKIE } from "@/lib/journal/timezone";
import { SESSIONS } from "@/lib/journal/vocab";
import Decimal from "decimal.js";

export const metadata = { title: "Analytics", robots: { index: false, follow: false } };

function pick(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** A plain-text description of the cumulative profit curve, for screen readers and for the table below the chart. */
function curveSummary(points: { at: string; cumulative: string }[], currency: string): string {
  if (points.length === 0) return "No closed trades yet, so there is no curve.";
  const first = points[0].cumulative;
  const last = points[points.length - 1].cumulative;
  return `Cumulative closed net P&L across ${points.length} trades: from ${first} to ${last} ${currency}.`;
}

/** Stepped SVG line of cumulative net P&L. Coordinates are for drawing only; every value is shown as text too. */
function Curve({ points }: { points: { at: string; cumulative: string }[] }) {
  if (points.length === 0) return null;
  const values = points.map((p) => Number(p.cumulative));
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const W = 640;
  const H = 200;
  const x = (i: number) => (points.length === 1 ? W / 2 : (i / (points.length - 1)) * W);
  const y = (v: number) => H - ((v - min) / span) * H;
  const path = points
    .map((p, i) => {
      const yy = y(Number(p.cumulative));
      return i === 0 ? `M ${x(i)} ${yy}` : `H ${x(i)} V ${yy}`;
    })
    .join(" ");
  return (
    <figure className="rounded-lg border border-ivory-300 bg-white p-4">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Stepped line of cumulative closed net P&L" className="h-auto w-full">
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} className="stroke-ivory-300" strokeWidth="1" />
        <path d={path} fill="none" className="stroke-navy-950" strokeWidth="2" />
      </svg>
      <figcaption className="mt-2 text-xs text-slate-700">Zero line is shown. Trades close in order; the line steps at each close.</figcaption>
    </figure>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await currentUser();
  if (!user) return null;
  const sp = await searchParams;
  const db = await getDb();
  const ctx = await journalContext(db, user.userId, (await cookies()).get(TZ_COOKIE)?.value);
  const requested = pick(sp, "account");
  const account = ctx.activeAccounts.find((a) => a.id === requested) ?? ctx.activeAccounts.find((a) => a.id === ctx.preferredAccountId) ?? ctx.activeAccounts[0];

  if (!account) {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Analytics</h1>
        <p className="mt-4 rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">Add a trading account to see analytics. <Link href="/dashboard/accounts" className="font-medium text-navy-950 underline underline-offset-4">Go to trading accounts</Link>.</p>
      </Container>
    );
  }

  const tz = ctx.timezone;
  const trades = await closedTradesForAccount(db, user.userId, account.id);
  const flows = (await listCashFlows(db, user.userId, account.id)) ?? [];
  const cashFlows = flows.map((f) => ({
    id: f.id,
    occurredAt: f.occurredAt.toISOString(),
    kind: f.kind as "deposit" | "withdrawal",
    amount: f.amount,
  }));
  const fullAccount = ctx.accounts.find((a) => a.id === account.id);
  const stats = dashboardStats({ trades, startingBalance: fullAccount?.startingBalance ?? null, cashFlows });
  const sm = stats.summary;
  const sessionLabel = (k: string | null) => (k === null ? "Not recorded" : (SESSION_LABELS as Record<string, string>)[k] ?? k);
  const cur = account.currency;
  const recent = trades.slice(-10).reverse();

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Analytics</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        Results from closed trades only, in {cur}. Deposits and withdrawals are shown separately and never counted as trading profit. Small samples do not show an edge.
      </p>

      <form method="get" aria-label="Choose account" className="mt-8 flex flex-wrap items-end gap-4 rounded-lg border border-ivory-300 bg-white p-5">
        <div>
          <label htmlFor="an-account" className={LABEL}>Account</label>
          <select id="an-account" name="account" defaultValue={account.id} className={INPUT}>
            {ctx.activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
          </select>
        </div>
        <button type="submit" className="min-h-11 inline-flex items-center rounded-md bg-navy-950 px-4 py-2 text-sm font-medium text-ivory-300">Show</button>
        <p className={HINT}>Each account is shown separately. Currencies are never added together. Timezone: {tz}.</p>
      </form>

      {trades.length === 0 ? (
        <p className="mt-8 rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">No closed trades in {account.name} yet. <Link href="/dashboard/journal" className="font-medium text-navy-950 underline underline-offset-4">Log a trade</Link> to see results.</p>
      ) : (
        <>
          <section aria-labelledby="kpi-title" className="mt-8">
            <h2 id="kpi-title" className="font-serif text-xl text-navy-950">Summary</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Tile label="Net realised P&L" value={`${sm.netPnl.toDecimalPlaces(2).toString()} ${cur}`} />
              <Tile label="Closed trades" value={String(sm.totalTrades)} note={`${sm.wins} wins · ${sm.losses} losses · ${sm.breakevens} breakeven`} />
              <Tile label="Win rate" value={fmtPct(sm.winRate)} note="Breakevens are not wins" />
              <Tile label="Profit factor" value={fmt(sm.profitFactor)} note={sm.profitFactor === null ? "Needs at least one losing trade" : "Gross profit ÷ gross loss"} />
              <Tile label="Average win" value={sm.averageWin ? `${sm.averageWin.toDecimalPlaces(2)} ${cur}` : "Not enough data"} />
              <Tile label="Average loss" value={sm.averageLoss ? `${sm.averageLoss.toDecimalPlaces(2)} ${cur}` : "Not enough data"} />
              <Tile label="Expectancy per trade" value={sm.monetaryExpectancy ? `${sm.monetaryExpectancy.toDecimalPlaces(2)} ${cur}` : "Not enough data"} note="Average net result per closed trade" />
              <Tile label="Average R" value={fmt(sm.averageR)} note={`${sm.rEligibleTrades} trades with a recorded risk. Others give no R.`} />
              <Tile label="Longest win streak" value={String(sm.longestWinStreak)} />
              <Tile label="Longest loss streak" value={String(sm.longestLossStreak)} />
              <Tile
                label="Closed-trade drawdown"
                value={stats.drawdown ? `${stats.drawdown.amount.toDecimalPlaces(2)} ${cur}` : "Needs a starting balance"}
                note="From closed trades only. Not intraday or mark-to-market."
              />
              <Tile
                label="Account balance now"
                value={stats.timeline ? `${stats.timeline.points.at(-1)?.balance ?? "Not enough data"} ${cur}` : "Needs a starting balance"}
                note="Starting balance plus trades, deposits and withdrawals"
              />
            </dl>
          </section>

          <section aria-labelledby="curve-title" className="mt-10">
            <h2 id="curve-title" className="font-serif text-xl text-navy-950">Cumulative profit</h2>
            <p className="mt-2 text-sm text-slate-700">{curveSummary(stats.curve, cur)}</p>
            <div className="mt-4"><Curve points={stats.curve} /></div>
          </section>

          <section aria-labelledby="breakdown-title" className="mt-10 space-y-6">
            <h2 id="breakdown-title" className="font-serif text-xl text-navy-950">Where results come from</h2>
            <p className="text-sm text-slate-700">Groups with fewer than {MIN_SAMPLE} trades are marked as small samples. Read them as notes, not conclusions.</p>
            <div className="grid gap-6 lg:grid-cols-2">
              <BreakdownTable title="By session" caption="Closed trades grouped by trading session" rows={sessionBreakdown(trades)} label={sessionLabel} currency={cur} />
              <BreakdownTable title="By instrument" caption="Closed trades grouped by instrument" rows={instrumentBreakdown(trades)} label={(k) => k ?? "Not recorded"} currency={cur} />
              <BreakdownTable title="By strategy" caption="Closed trades grouped by strategy version name" rows={strategyBreakdown(trades)} label={(k) => k ?? "Not set"} currency={cur} />
              <BreakdownTable title="By weekday (closing day)" caption="Closed trades grouped by weekday of closing time" rows={weekdayBreakdown(trades, tz)} label={(k) => k ?? "Not recorded"} currency={cur} />
              <BreakdownTable title="Plan followed" caption="Closed trades grouped by whether the plan was followed" rows={adherenceBreakdown(trades)} label={(k) => k ?? "Not assessed"} currency={cur} />
            </div>
          </section>

          <section aria-labelledby="behaviour-title" className="mt-10 space-y-6">
            <h2 id="behaviour-title" className="font-serif text-xl text-navy-950">Patterns you recorded</h2>
            <p className="text-sm text-slate-700">These come only from choices you made. Recording a pattern is not a judgement. &quot;Not recorded&quot; is kept separate from &quot;no&quot;.</p>
            <div className="grid gap-6 lg:grid-cols-2">
              {BEHAVIOUR_FLAGS.map((f) => {
                const rows = flagBreakdown(trades, f.key as FlagKey);
                if (rows.length === 0) return null;
                const label = (k: string | null) => (k === "yes" ? "Yes" : k === "no" ? "No" : "Not recorded");
                return (
                  <BreakdownTable
                    key={f.key}
                    title={f.label}
                    caption={`Trades grouped by whether ${f.label.toLowerCase()} was recorded`}
                    rows={rows.map((r) => ({ key: r.state === "not_recorded" ? null : r.state, summary: r.summary, smallSample: r.smallSample }))}
                    label={label}
                    currency={cur}
                  />
                );
              })}
            </div>
          </section>

          <section aria-labelledby="recent-title" className="mt-10">
            <h2 id="recent-title" className="font-serif text-xl text-navy-950">Recent trades</h2>
            <ul className="mt-4 divide-y divide-ivory-300 rounded-lg border border-ivory-300 bg-white">
              {recent.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span className="text-navy-950">{t.instrument} {t.direction === "long" ? "buy" : "sell"}</span>
                  <span className="text-slate-700">{new Date(t.closedAt).toISOString().slice(0, 16).replace("T", " ")} UTC</span>
                  <span className={`tabular-nums ${new Decimal(t.netPnl).gt(0) ? "text-positive" : new Decimal(t.netPnl).lt(0) ? "text-negative" : "text-navy-950"}`}>{t.netPnl} {cur}</span>
                  <Link href={`/dashboard/trades?account=${account.id}`} className="font-medium text-navy-950 underline underline-offset-4">All trades</Link>
                </li>
              ))}
            </ul>
          </section>
          <p className="mt-6 text-xs text-slate-600">Sessions in use: {SESSIONS.map((s) => SESSION_LABELS[s]).join(", ")}.</p>
        </>
      )}
    </Container>
  );
}
