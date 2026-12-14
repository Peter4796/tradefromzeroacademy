import type Decimal from "decimal.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatPercent, formatR, formatRatio } from "@/lib/format";
import type { GroupRow, JournalAnalytics } from "@/lib/journal/analytics";
import { DEMO_ACCOUNT } from "@/lib/journal/demo-data";
import { cn } from "@/lib/utils";

const CUR = DEMO_ACCOUNT.currency;

function signedTone(v: Decimal | null | undefined) {
  if (!v) return undefined;
  return v.gt(0) ? "text-positive" : v.lt(0) ? "text-negative" : "text-navy-950";
}

export function KpiGrid({ a, compact = false, columns = 4 }: { a: JournalAnalytics; compact?: boolean; columns?: 2 | 4 }) {
  const s = a.summary;
  const tiles: { label: string; value: string; tone?: string; note: string }[] = [
    { label: "Realized balance", value: formatMoney(a.realizedBalance, CUR), note: `From ${formatMoney(a.startingBalance, CUR)}` },
    { label: "Net trading P&L", value: formatMoney(s.netPnl, CUR, { signed: true }), tone: signedTone(s.netPnl), note: `${s.totalTrades} closed trades` },
    { label: "Win rate", value: formatPercent(s.winRate?.mul(100), 0), note: `${s.wins}W · ${s.losses}L · ${s.breakevens}BE` },
    { label: "Profit factor", value: s.profitFactor ? formatRatio(s.profitFactor) : "No losses", note: "Gross profit ÷ gross loss" },
    { label: "Expectancy", value: formatMoney(s.monetaryExpectancy, CUR, { signed: true }), tone: signedTone(s.monetaryExpectancy), note: "Average net P&L per trade" },
    { label: "Average R", value: formatR(s.averageR), tone: signedTone(s.averageR), note: `${s.rEligibleTrades} trades with a known risk` },
    { label: "Max drawdown", value: formatMoney(a.drawdown.amount, CUR), note: a.drawdown.percent?.gt(0) ? `Largest % decline: ${formatPercent(a.drawdown.percent, 1)}` : "No decline from peak" },
    { label: "Plan followed", value: a.adherenceRate ? formatPercent(a.adherenceRate.mul(100), 0) : "—", note: `${a.assessedTrades} trades assessed` },
  ];
  const shown = compact ? tiles.slice(0, 4) : tiles;
  return (
    <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ivory-300 bg-ivory-300", columns === 4 && "lg:grid-cols-4")}>
      {shown.map((t) => (
        <div key={t.label} className="min-w-0 bg-ivory-50 p-4 sm:p-5">
          <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">{t.label}</dt>
          <dd className={cn("num mt-2 whitespace-nowrap font-serif text-xl leading-tight sm:text-[1.5rem] text-navy-950 xl:text-[1.75rem]", t.tone)}>{t.value}</dd>
          <dd className="mt-1 text-xs leading-snug text-slate-500">{t.note}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RiskPanel({ a }: { a: JournalAnalytics }) {
  const rows: [string, string][] = [
    ["Average risk, normalised", a.risk.averageRiskPercent ? `${formatPercent(a.risk.averageRiskPercent, 2)} of starting balance (not historical risk)` : "—"],
    ["Largest risk, normalised", a.risk.largestRiskPercent ? `${formatPercent(a.risk.largestRiskPercent, 2)} of starting balance (not historical risk)` : "—"],
    ["Largest losing trade", a.summary.largestLoss ? formatMoney(a.summary.largestLoss, CUR, { signed: true }) : "—"],
    ["Longest losing streak", `${a.summary.longestLossStreak} trades`],
    ["Max drawdown", a.drawdown.percent?.gt(0) ? `${formatMoney(a.drawdown.amount, CUR)} (largest monetary); ${formatPercent(a.drawdown.percent, 1)} (largest percentage, found separately)` : "None"],
    ["Trades with unknown risk", `${a.risk.unknownRiskTrades} (excluded from R)`],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk management</CardTitle>
        <CardDescription>Measured from the risk you recorded. Unknown risk is never assumed to be zero.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="divide-y divide-ivory-200 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-slate-500">{k}</dt>
              <dd className="num text-right font-medium text-navy-950">{v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export function GroupTable({ rows, keyLabel, empty }: { rows: GroupRow[]; keyLabel: string; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <div role="region" aria-label={`${keyLabel} breakdown, scrollable`} tabIndex={0} className="-mx-2 overflow-x-auto rounded-sm px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">
      <table className="w-full min-w-[22rem] text-sm">
        <thead>
          <tr className="border-b border-ivory-300 text-left text-xs uppercase tracking-wider text-slate-500">
            <th scope="col" className="py-2 pr-3 font-medium">{keyLabel}</th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">Trades</th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">Win rate</th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">Avg R</th>
            <th scope="col" className="py-2 text-right font-medium">Net P&L</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-ivory-200">
              <th scope="row" className="py-2.5 pr-3 text-left font-medium text-navy-950">{r.label}</th>
              <td className="num py-2.5 pr-3 text-right">{r.trades}</td>
              <td className="num py-2.5 pr-3 text-right">{formatPercent(r.winRate?.mul(100), 0)}</td>
              <td className={cn("num py-2.5 pr-3 text-right", signedTone(r.averageR))}>{formatR(r.averageR)}</td>
              <td className={cn("num py-2.5 text-right font-medium", signedTone(r.net))}>{formatMoney(r.net, CUR, { signed: true })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
