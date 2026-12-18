import Link from "next/link";
import Decimal from "decimal.js";
import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { closedTradesForAccount } from "@/lib/journal/trades-service";
import { calendarMonth } from "@/lib/journal/stats";
import { journalContext, displayMoney, dayRangeUtc } from "@/lib/journal/page-context";
import { isValidTimeZone } from "@/lib/finance/dates";
import { TZ_COOKIE } from "@/lib/journal/timezone";

export const metadata = { title: "Trading calendar", robots: { index: false, follow: false } };

/** Adds days to a YYYY-MM-DD date (UTC arithmetic, no timezone involved). */
function shiftDay(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const WEEKDAY_HEADS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function pick(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await currentUser();
  if (!user) return null;
  const sp = await searchParams;
  const db = await getDb();
  const ctx = await journalContext(db, user.userId, (await cookies()).get(TZ_COOKIE)?.value);
  const tzParam = pick(sp, "tz");
  const tz = tzParam && isValidTimeZone(tzParam) ? tzParam : ctx.timezone;

  const requested = pick(sp, "account");
  const account = ctx.activeAccounts.find((a) => a.id === requested) ?? ctx.activeAccounts.find((a) => a.id === ctx.preferredAccountId) ?? ctx.activeAccounts[0];

  const now = new Date();
  const monthParam = /^\d{4}-\d{2}$/.test(pick(sp, "month")) ? pick(sp, "month") : "";
  const year = monthParam ? Number(monthParam.slice(0, 4)) : Number(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric" }).format(now));
  const month = monthParam ? Number(monthParam.slice(5, 7)) : Number(new Intl.DateTimeFormat("en-CA", { timeZone: tz, month: "2-digit" }).format(now));
  const prev = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;

  if (!account) {
    return (
      <Container className="py-10 sm:py-14">
        <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Trading calendar</h1>
        <p className="mt-4 rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">Add a trading account to see its calendar. <Link href="/dashboard/accounts" className="font-medium text-navy-950 underline underline-offset-4">Go to trading accounts</Link>.</p>
      </Container>
    );
  }

  // Load only this month plus a day either side, so timezone offsets at the edges are included. calendarMonth
  // then counts only the days that belong to the displayed month.
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const range = dayRangeUtc(shiftDay(monthStart, -1), shiftDay(monthStart, 33), tz);
  const trades = await closedTradesForAccount(db, user.userId, account.id, range);
  const cal = calendarMonth(trades, tz, year, month);
  const qs = (extra: Record<string, string>) => "?" + new URLSearchParams({ account: account.id, tz, ...extra }).toString();

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Trading calendar</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        One account at a time, in its own currency ({account.currency}). Days are grouped by when each trade closed, in {tz}.
      </p>

      <form method="get" aria-label="Calendar filters" className="mt-8 grid gap-4 rounded-lg border border-ivory-300 bg-white p-5 sm:grid-cols-3">
        <div>
          <label htmlFor="cal-account" className={LABEL}>Account</label>
          <select id="cal-account" name="account" defaultValue={account.id} className={INPUT}>
            {ctx.activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="cal-tz" className={LABEL}>Timezone</label>
          <input id="cal-tz" name="tz" defaultValue={tz} className={INPUT} aria-describedby="cal-tz-hint" />
          <p id="cal-tz-hint" className={HINT}>An IANA name such as Europe/London. Set a permanent choice in Settings.</p>
        </div>
        <div>
          <label htmlFor="cal-month" className={LABEL}>Month</label>
          <input id="cal-month" name="month" type="month" defaultValue={`${year}-${String(month).padStart(2, "0")}`} className={INPUT} />
        </div>
        <div className="sm:col-span-3"><button type="submit" className="min-h-11 inline-flex items-center rounded-md bg-navy-950 px-4 py-2 text-sm font-medium text-ivory-300">Show this view</button></div>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Change month" className="flex items-center gap-4 text-sm">
          <Link href={qs({ month: prev })} className="inline-flex min-h-11 items-center font-medium text-navy-950 underline underline-offset-4">Previous month</Link>
          <h2 className="font-serif text-xl text-navy-950">{MONTH_NAMES[month - 1]} {year}</h2>
          <Link href={qs({ month: next })} className="inline-flex min-h-11 items-center font-medium text-navy-950 underline underline-offset-4">Next month</Link>
        </nav>
        <p className="text-sm text-slate-700">
          Month: <span className="font-medium tabular-nums">{displayMoney(cal.net)} {account.currency}</span> · {cal.trades} trades · {cal.profitableDays} profitable, {cal.losingDays} losing, {cal.breakevenDays} breakeven days
        </p>
      </div>

      {trades.length === 0 ? (
        <p className="mt-6 rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">No closed trades in this account yet. <Link href="/dashboard/journal" className="font-medium text-navy-950 underline underline-offset-4">Log a trade</Link>.</p>
      ) : null}

      <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Calendar month, scrollable">
        <table className="w-full min-w-[640px] border-separate border-spacing-1 text-sm">
          <caption className="sr-only">Trading days for {MONTH_NAMES[month - 1]} {year}. Each day lists net P&amp;L and trade count; the weekly column totals the week.</caption>
          <thead>
            <tr>
              {WEEKDAY_HEADS.map((d) => <th key={d} scope="col" className="px-2 py-1 text-left text-xs uppercase tracking-wide text-slate-600">{d}</th>)}
              <th scope="col" className="px-2 py-1 text-left text-xs uppercase tracking-wide text-slate-600">Week</th>
            </tr>
          </thead>
          <tbody>
            {cal.weeks.map((w, wi) => (
              <tr key={wi}>
                {w.days.map((d) => {
                  const pnl = new Decimal(d.net);
                  const tone = !d.inMonth ? "bg-ivory-100 text-slate-700" : d.trades === 0 ? "bg-white text-slate-700" : pnl.gt(0) ? "bg-positive/10 text-navy-950" : pnl.lt(0) ? "bg-negative/10 text-navy-950" : "bg-ivory-100 text-navy-950";
                  const dayNum = Number(d.date.slice(8, 10));
                  const body = (
                    <>
                      <span className="block text-xs text-slate-600">{dayNum}</span>
                      {d.trades > 0 ? (
                        <>
                          <span className="block font-medium tabular-nums">{displayMoney(d.net)}</span>
                          <span className="block text-xs">{d.trades} {d.trades === 1 ? "trade" : "trades"}</span>
                        </>
                      ) : null}
                    </>
                  );
                  return (
                    <td key={d.date} className={`h-20 w-24 rounded-md border border-ivory-300 p-2 align-top ${tone}`}>
                      {d.trades > 0 && d.inMonth ? (
                        <Link href={`/dashboard/trades?account=${account.id}&from=${d.date}&to=${d.date}&tz=${tz}`} className="block h-full rounded text-navy-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">
                          <span className="sr-only">{d.date}: </span>{body}
                        </Link>
                      ) : body}
                    </td>
                  );
                })}
                <td className="px-2 py-1 align-top text-sm tabular-nums text-navy-950">
                  <span className="block font-medium">{displayMoney(w.net)}</span>
                  <span className="block text-xs text-slate-700">{w.trades} trades</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-slate-700">Days outside this month are shaded and not counted. Select a day with trades to list them.</p>
    </Container>
  );
}
