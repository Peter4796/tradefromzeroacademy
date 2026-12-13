import Decimal from "decimal.js";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Monthly calendar of daily net P&L. Days are keyed by YYYY-MM-DD in UTC. */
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

  const monthLabel = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  let profitDays = 0;
  let lossDays = 0;
  let monthTotal = new Decimal(0);
  for (const [day, pnl] of dailyPnl) {
    if (!day.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)) continue;
    monthTotal = monthTotal.plus(pnl);
    if (pnl.gt(0)) profitDays++;
    else if (pnl.lt(0)) lossDays++;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h3 className="font-serif text-xl text-navy-950">{monthLabel}</h3>
        <p className="num text-sm text-slate-500">
          Net <span className={cn("font-medium", monthTotal.gt(0) ? "text-positive" : monthTotal.lt(0) ? "text-negative" : "text-navy-900")}>{formatMoney(monthTotal, "USD", { signed: true })}</span>
          <span className="mx-2 text-ivory-300">|</span>
          {profitDays} profit {profitDays === 1 ? "day" : "days"}, {lossDays} loss {lossDays === 1 ? "day" : "days"}
        </p>
      </div>

      <div role="table" aria-label={`Trading calendar, ${monthLabel}`} className="mt-4">
        <div role="row" className="grid grid-cols-7 gap-1 text-center text-xs font-medium uppercase tracking-wider text-slate-500">
          {WEEKDAYS.map((d) => (
            <div role="columnheader" key={d} className="py-1">{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={`empty-${i}`} aria-hidden="true" className="aspect-[4/3] rounded-md" />;
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const pnl = dailyPnl.get(key);
            const tone = !pnl ? "none" : pnl.gt(0) ? "win" : pnl.lt(0) ? "loss" : "be";
            return (
              <div
                key={key}
                role="cell"
                aria-label={pnl ? `${key}: ${formatMoney(pnl, "USD", { signed: true })}` : `${key}: no trades`}
                className={cn(
                  "flex aspect-[4/3] flex-col justify-between rounded-md border p-1.5 text-left sm:p-2",
                  tone === "none" && "border-ivory-300 bg-ivory-50 text-slate-500",
                  tone === "win" && "border-positive/25 bg-positive-bg text-positive",
                  tone === "loss" && "border-negative/25 bg-negative-bg text-negative",
                  tone === "be" && "border-ivory-300 bg-ivory-200 text-navy-900",
                )}
              >
                <span className="num text-xs">{day}</span>
                {pnl && (
                  <span className="num truncate text-[0.7rem] font-semibold sm:text-xs">
                    {formatMoney(pnl, "USD", { signed: true }).replace(".00", "")}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">Illustrative sample data. Green days were net profitable, red days net losing.</p>
    </div>
  );
}
