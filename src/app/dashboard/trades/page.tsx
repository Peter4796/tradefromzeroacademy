import Link from "next/link";
import Decimal from "decimal.js";
import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { listTrades, PAGE_SIZE, type SortKey, type TradeFilters } from "@/lib/journal/trades-service";
import { journalContext, dayRangeUtc, displayMoney } from "@/lib/journal/page-context";
import { SESSION_LABELS } from "@/lib/journal/trade-input";
import { SESSIONS } from "@/lib/journal/vocab";
import { utcToZonedLocal } from "@/lib/journal/time";
import { isValidTimeZone } from "@/lib/finance/dates";
import { TZ_COOKIE } from "@/lib/journal/timezone";

export const metadata = { title: "Trade history", robots: { index: false, follow: false } };

const SORTS: { value: SortKey; label: string }[] = [
  { value: "closed_desc", label: "Closed, newest first" },
  { value: "closed_asc", label: "Closed, oldest first" },
  { value: "net_desc", label: "Net P&L, highest first" },
  { value: "net_asc", label: "Net P&L, lowest first" },
  { value: "instrument_asc", label: "Instrument, A to Z" },
];

function pick(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function TradesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await currentUser();
  if (!user) return null;
  const sp = await searchParams;
  const db = await getDb();
  const ctx = await journalContext(db, user.userId, (await cookies()).get(TZ_COOKIE)?.value);
  const tzParam = pick(sp, "tz");
  const tz = tzParam && isValidTimeZone(tzParam) ? tzParam : ctx.timezone;

  const sort = (SORTS.map((x) => x.value) as string[]).includes(pick(sp, "sort")) ? (pick(sp, "sort") as SortKey) : "closed_desc";
  const page = Math.max(1, Number.parseInt(pick(sp, "page"), 10) || 1);
  const range = dayRangeUtc(pick(sp, "from"), pick(sp, "to"), tz);
  const outcome = pick(sp, "outcome");
  const filters: TradeFilters = {
    accountId: pick(sp, "account") || undefined,
    instrument: pick(sp, "instrument") || undefined,
    direction: pick(sp, "direction") === "long" || pick(sp, "direction") === "short" ? (pick(sp, "direction") as "long" | "short") : undefined,
    outcome: outcome === "win" || outcome === "loss" || outcome === "breakeven" ? outcome : undefined,
    from: range.from,
    to: range.to,
    strategyId: pick(sp, "strategy") || undefined,
    session: (SESSIONS as readonly string[]).includes(pick(sp, "session")) ? pick(sp, "session") : undefined,
    tag: pick(sp, "tag") || undefined,
    planFollowed: (["yes", "no", "not_assessed"] as const).find((x) => x === pick(sp, "plan")),
  };
  const result = await listTrades(db, user.userId, filters, sort, page);
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const exportHref = `/api/journal/export${filters.accountId ? `?account=${encodeURIComponent(filters.accountId)}` : ""}`;
  const qs = (overrides: Record<string, string>) => {
    const base: Record<string, string> = { account: pick(sp, "account"), instrument: pick(sp, "instrument"), direction: pick(sp, "direction"), outcome, from: pick(sp, "from"), to: pick(sp, "to"), strategy: pick(sp, "strategy"), session: pick(sp, "session"), tag: pick(sp, "tag"), plan: pick(sp, "plan"), sort, ...overrides };
    return "?" + new URLSearchParams(Object.entries({ ...base, tz: tzParam }).filter(([, v]) => v)).toString();
  };

  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Trade history</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
            Amounts show in each trade&apos;s own account currency. Totals are shown per account on the analytics and calendar pages, never across currencies.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/dashboard/journal" className="inline-flex min-h-11 items-center rounded-md bg-navy-950 px-4 py-2 font-medium text-ivory-300">Quick log</Link>
          <Link href="/dashboard/trades/import" className="inline-flex min-h-11 items-center rounded-md border border-ivory-300 bg-white px-4 py-2 font-medium text-navy-950">Import CSV</Link>
          <a href={exportHref} className="inline-flex min-h-11 items-center rounded-md border border-ivory-300 bg-white px-4 py-2 font-medium text-navy-950">Export CSV</a>
        </div>
      </div>

      <form method="get" aria-label="Filter trades" className="mt-8 grid gap-4 rounded-lg border border-ivory-300 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="account" className={LABEL}>Account</label>
          <select id="account" name="account" defaultValue={pick(sp, "account")} className={INPUT}>
            <option value="">All accounts</option>
            {ctx.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.currency}){a.archived ? ", archived" : ""}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="instrument" className={LABEL}>Instrument</label>
          <input id="instrument" name="instrument" defaultValue={pick(sp, "instrument")} maxLength={20} className={INPUT} />
        </div>
        <div>
          <label htmlFor="direction" className={LABEL}>Direction</label>
          <select id="direction" name="direction" defaultValue={pick(sp, "direction")} className={INPUT}>
            <option value="">Any</option><option value="long">Buy (long)</option><option value="short">Sell (short)</option>
          </select>
        </div>
        <div>
          <label htmlFor="outcome" className={LABEL}>Outcome</label>
          <select id="outcome" name="outcome" defaultValue={outcome} className={INPUT}>
            <option value="">Any</option><option value="win">Win</option><option value="loss">Loss</option><option value="breakeven">Breakeven</option>
          </select>
        </div>
        <div>
          <label htmlFor="from" className={LABEL}>Closed from</label>
          <input id="from" name="from" type="date" defaultValue={pick(sp, "from")} className={INPUT} />
        </div>
        <div>
          <label htmlFor="to" className={LABEL}>Closed to</label>
          <input id="to" name="to" type="date" defaultValue={pick(sp, "to")} className={INPUT} />
        </div>
        <div>
          <label htmlFor="strategy" className={LABEL}>Strategy</label>
          <select id="strategy" name="strategy" defaultValue={pick(sp, "strategy")} className={INPUT}>
            <option value="">Any</option>
            {ctx.strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="session" className={LABEL}>Session</label>
          <select id="session" name="session" defaultValue={pick(sp, "session")} className={INPUT}>
            <option value="">Any</option>
            {SESSIONS.map((s) => <option key={s} value={s}>{SESSION_LABELS[s]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tag" className={LABEL}>Tag</label>
          <input id="tag" name="tag" defaultValue={pick(sp, "tag")} maxLength={24} className={INPUT} />
        </div>
        <div>
          <label htmlFor="plan" className={LABEL}>Plan followed</label>
          <select id="plan" name="plan" defaultValue={pick(sp, "plan")} className={INPUT}>
            <option value="">Any</option><option value="yes">Yes</option><option value="no">No</option><option value="not_assessed">Not assessed</option>
          </select>
        </div>
        <div>
          <label htmlFor="sort" className={LABEL}>Sort by</label>
          <select id="sort" name="sort" defaultValue={sort} className={INPUT}>
            {SORTS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4">
          <button type="submit" className="min-h-11 inline-flex items-center rounded-md bg-navy-950 px-5 py-2.5 text-sm font-medium text-ivory-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">Apply filters</button>
          <Link href="/dashboard/trades" className="inline-flex min-h-11 items-center text-sm font-medium text-navy-950 underline underline-offset-4">Clear</Link>
          <p className={HINT}>Dates use your timezone ({tz}).</p>
        </div>
      </form>

      <section aria-labelledby="results-title" className="mt-8">
        <h2 id="results-title" className="font-serif text-xl text-navy-950">{result.total} {result.total === 1 ? "trade" : "trades"}</h2>
        {result.total === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-ivory-300 bg-white p-6 text-sm text-slate-700">
            {ctx.activeAccounts.length === 0 ? "No trades yet. Add an account first." : "No trades match these filters. Try clearing one."}
            {ctx.activeAccounts.length > 0 ? <> <Link href="/dashboard/journal" className="font-medium text-navy-950 underline underline-offset-4">Log a trade</Link>.</> : null}
          </div>
        ) : (
          <>
            {/* Small screens: one card per trade, so nothing needs sideways scrolling. */}
            <ul className="mt-4 space-y-3 sm:hidden" aria-label="Trades">
              {result.rows.map(({ trade: t, accountName: an, accountCurrency, strategyName, tags }) => {
                const pnl = t.netPnl ? new Decimal(t.netPnl) : null;
                const tone = pnl === null ? "" : pnl.gt(0) ? "text-positive" : pnl.lt(0) ? "text-negative" : "text-slate-700";
                return (
                  <li key={t.id} className="rounded-lg border border-ivory-300 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-navy-950">{t.instrument} {t.direction === "long" ? "buy" : "sell"}</p>
                        <p className="mt-1 text-sm text-slate-700">{t.closedAt ? utcToZonedLocal(t.closedAt, tz).replace("T", " ") : "Not recorded"}</p>
                        <p className="mt-1 text-sm text-slate-700">{an} ({accountCurrency}) · {strategyName ?? "No strategy"}</p>
                        {tags.length > 0 ? <p className="mt-1 text-xs text-slate-700">Tags: {tags.join(", ")}</p> : null}
                      </div>
                      <p className={`text-right font-medium tabular-nums ${tone}`}>{displayMoney(t.netPnl)}</p>
                    </div>
                    <Link href={`/dashboard/trades/${t.id}`} className="mt-3 inline-block text-sm font-medium text-navy-950 underline underline-offset-4">Open trade in {t.instrument}</Link>
                  </li>
                );
              })}
            </ul>
            {/* Wider screens: a sortable-looking table with the same information. */}
            <div className="mt-4 hidden overflow-x-auto rounded-lg border border-ivory-300 bg-white sm:block" tabIndex={0} role="region" aria-label="Trades table, scrollable">
              <table className="w-full min-w-[640px] text-left text-sm">
                <caption className="sr-only">Closed trades matching the filters, with account, instrument, direction, closing time and net result.</caption>
                <thead className="border-b border-ivory-300 text-xs uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3">Closed</th>
                    <th scope="col" className="px-4 py-3">Account</th>
                    <th scope="col" className="px-4 py-3">Instrument</th>
                    <th scope="col" className="px-4 py-3">Direction</th>
                    <th scope="col" className="px-4 py-3 text-right">Net P&amp;L</th>
                    <th scope="col" className="px-4 py-3">Strategy</th>
                    <th scope="col" className="px-4 py-3">Tags</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map(({ trade: t, accountName: an, accountCurrency, strategyName, tags }) => {
                    const pnl = t.netPnl ? new Decimal(t.netPnl) : null;
                    const tone = pnl === null ? "" : pnl.gt(0) ? "text-positive" : pnl.lt(0) ? "text-negative" : "text-slate-700";
                    return (
                      <tr key={t.id} className="border-b border-ivory-300 last:border-0">
                        <td className="px-4 py-3 whitespace-nowrap">{t.closedAt ? utcToZonedLocal(t.closedAt, tz).replace("T", " ") : "Not recorded"}</td>
                        <td className="px-4 py-3">{an} <span className="text-slate-600">({accountCurrency})</span></td>
                        <td className="px-4 py-3 font-medium text-navy-950">{t.instrument}</td>
                        <td className="px-4 py-3">{t.direction === "long" ? "Buy" : "Sell"}</td>
                        <td className={`px-4 py-3 text-right font-medium tabular-nums ${tone}`}>{displayMoney(t.netPnl)}</td>
                        <td className="px-4 py-3">{strategyName ?? "Not set"}</td>
                        <td className="px-4 py-3">{tags.join(", ") || "None"}</td>
                        <td className="px-4 py-3 text-right"><Link href={`/dashboard/trades/${t.id}`} className="font-medium text-navy-950 underline underline-offset-4">Open<span className="sr-only"> trade in {t.instrument}</span></Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
              {page > 1 ? <Link href={qs({ page: String(page - 1) })} className="font-medium text-navy-950 underline underline-offset-4">Previous page</Link> : <span />}
              <span className="text-slate-700">Page {page} of {pages}</span>
              {page < pages ? <Link href={qs({ page: String(page + 1) })} className="font-medium text-navy-950 underline underline-offset-4">Next page</Link> : <span />}
            </nav>
          </>
        )}
      </section>
    </Container>
  );
}
