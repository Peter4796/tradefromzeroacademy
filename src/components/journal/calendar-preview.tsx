import Decimal from "decimal.js";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Monthly calendar of daily net P&L, as a native table so assistive technology
 * gets row and column structure. Days are keyed by YYYY-MM-DD in UTC.
 */
export function CalendarPreview({
  year,
  month,
  dailyPnl,
}: {
  year: number;
  /** 0-indexed month, as in Date. */
  month: number;
  dailyPnl: Map<string, Decimal>;
}) {
  const first = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  // Monday-first offset: Sunday (0) becomes 6.
  const offset = (first.getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const monthLabel = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;

  let profitDays = 0;
  let lossDays = 0;
  let monthTotal = new Decimal(0);
  for (const [day, pnl] of dailyPnl) {
    if (!day.startsWith(prefix)) continue;
    monthTotal = monthTotal.plus(pnl);
    if (pnl.gt(0)) profitDays++;
    else if (pnl.lt(0)) lossDays++;
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-serif text-xl text-navy-950">{monthLabel}</h3>
        <p className="num text-sm text-slate-500">
          Net{" "}
          <span className={cn("font-medium", monthTotal.gt(0) ? "text-positive" : monthTotal.lt(0) ? "text-negative" : "text-navy-900")}>
            {formatMoney(monthTotal, "USD", { signed: true })}
          </span>
        </p>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {profitDays} profitable {profitDays === 1 ? "day" : "days"} · {lossDays} losing {lossDays === 1 ? "day" : "days"}
      </p>

      <div role="region" aria-label={`Trading calendar for ${monthLabel}, scrollable`} tabIndex={0} className="mt-4 overflow-x-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">
        <table className="w-full min-w-[18rem] table-fixed border-separate border-spacing-1 text-center">
          <caption className="sr-only">Daily net P&amp;L for {monthLabel}</caption>
          <thead>
            <tr>
              {WEEKDAYS.map((d) => (
                <th key={d} scope="col" className="pb-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, wi) => (
              <tr key={wi}>
                {week.map((day, di) => {
                  if (day === null) return <td key={`e-${di}`} aria-hidden="true" className="h-16 sm:h-20" />;
                  const key = `${prefix}-${String(day).padStart(2, "0")}`;
                  const pnl = dailyPnl.get(key);
                  const tone = !pnl ? "none" : pnl.gt(0) ? "win" : pnl.lt(0) ? "loss" : "be";
                  return (
                    <td
                      key={key}
                      className={cn(
                        "h-16 rounded-md border p-1 align-top text-left sm:h-20 sm:p-2",
                        tone === "none" && "border-ivory-300 bg-ivory-50 text-slate-500",
                        tone === "win" && "border-positive/30 bg-positive-bg text-navy-950",
                        tone === "loss" && "border-negative/30 bg-negative-bg text-navy-950",
                        tone === "be" && "border-ivory-300 bg-ivory-200 text-navy-900",
                      )}
                    >
                      <span className="num block text-xs text-slate-700">
                        <span className="sr-only">{key}: </span>
                        {day}
                      </span>
                      {pnl && (
                        <span className={cn("num mt-1 block truncate text-[0.7rem] font-semibold sm:text-xs", tone === "win" ? "text-positive" : tone === "loss" ? "text-negative" : "text-navy-900")}>
                          <span className="sr-only">{pnl.gt(0) ? "profit " : pnl.lt(0) ? "loss " : "breakeven "}</span>
                          {formatMoney(pnl, "USD", { signed: true }).replace(".00", "")}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">Illustrative sample data. Green days were net profitable, red days net losing.</p>
    </div>
  );
}
