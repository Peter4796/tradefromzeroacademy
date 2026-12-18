import type Decimal from "decimal.js";
import { MIN_SAMPLE, type BreakdownRow } from "@/lib/journal/stats";

/** Shows a statistic, or a plain reason when it cannot be computed. Never a zero in place of an unknown value. */
export function fmt(value: Decimal | null | undefined, suffix = ""): string {
  if (value === null || value === undefined) return "Not enough data";
  return `${value.toDecimalPlaces(2).toString()}${suffix}`;
}

export function fmtPct(value: Decimal | null | undefined): string {
  if (value === null || value === undefined) return "Not enough data";
  return `${value.mul(100).toDecimalPlaces(1).toString()}%`;
}

export function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border border-ivory-300 bg-white p-4">
      <dt className="text-xs uppercase tracking-wide text-slate-600">{label}</dt>
      <dd className="mt-1 font-serif text-2xl text-navy-950 tabular-nums">{value}</dd>
      {note ? <p className="mt-1 text-xs text-slate-600">{note}</p> : null}
    </div>
  );
}

export function BreakdownTable({ title, caption, rows, label, currency }: { title: string; caption: string; rows: BreakdownRow[]; label: (key: string | null) => string; currency: string }) {
  if (rows.length === 0) return null;
  return (
    <section className="rounded-lg border border-ivory-300 bg-white p-5">
      <h3 className="font-serif text-lg text-navy-950">{title}</h3>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={`${title} table, scrollable`}>
        <table className="w-full min-w-[480px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-ivory-300 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="py-2">Group</th>
              <th scope="col" className="py-2 text-right">Trades</th>
              <th scope="col" className="py-2 text-right">Win rate</th>
              <th scope="col" className="py-2 text-right">Net P&amp;L ({currency})</th>
              <th scope="col" className="py-2">Sample</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={label(r.key)} className="border-b border-ivory-300 last:border-0">
                <th scope="row" className="py-2 text-left font-medium text-navy-950">{label(r.key)}</th>
                <td className="py-2 text-right tabular-nums">{r.summary.totalTrades}</td>
                <td className="py-2 text-right tabular-nums">{fmtPct(r.summary.winRate)}</td>
                <td className="py-2 text-right tabular-nums">{r.summary.netPnl.toDecimalPlaces(2).toString()}</td>
                <td className="py-2 text-xs text-slate-700">
                  {r.smallSample ? `Small sample (under ${MIN_SAMPLE}). Not evidence of an edge.` : "Sample of 30 or more"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
