/**
 * Journal analytics. Pure functions over closed trades: no framework, no I/O.
 * Used by the public demonstration workspace now and by the live journal later.
 *
 * Basis of each figure:
 * - Balance, drawdown and performance: realized trade P&L. Deposits and withdrawals
 *   change the account balance but are never counted as trading performance.
 * - Calendar and daily totals: grouped by calendar date in the supplied timezone.
 * - Risk percentages: normalised to the starting balance. They are NOT the percentage
 *   actually risked at each historical entry, which requires balance-at-entry data.
 */
import Decimal from "decimal.js";
import { parseMoney } from "@/lib/finance/trade-metrics";
import { buildAccountTimeline, type CashFlow } from "@/lib/finance/account-timeline";
import { localDateKey, isValidTimeZone } from "@/lib/finance/dates";
import { maxRealizedDrawdown, riskPercent, summarizeClosedTrades, type TradeSummary } from "@/lib/finance/trade-metrics";
import type { DemoTrade, RuleAdherence } from "./demo-data";

export interface GroupRow {
  key: string;
  label: string;
  trades: number;
  winRate: Decimal | null;
  net: Decimal;
  averageR: Decimal | null;
}

export interface AnalyticsOptions {
  /** IANA timezone used to assign trades to calendar days. Defaults to UTC. */
  timeZone?: string;
  /** Deposits and withdrawals. Affect the balance, never the performance figures. */
  cashflows?: CashFlow[];
}

export interface JournalAnalytics {
  timeZone: string;
  startingBalance: Decimal | null;
  /** Realized balance from trades only (excludes cash flows). */
  realizedBalance: Decimal;
  /** Account balance including cash flows. */
  accountBalance: Decimal | null;
  summary: TradeSummary;
  drawdown: ReturnType<typeof maxRealizedDrawdown>;
  curve: { label: string; balance: number }[];
  byDay: Map<string, Decimal>;
  /** Month to show in the calendar: the month of the latest valid trade, or null. */
  calendarMonth: { year: number; month: number } | null;
  adherence: GroupRow[];
  adherenceRate: Decimal | null;
  assessedTrades: number;
  strategies: GroupRow[];
  instruments: GroupRow[];
  risk: {
    /** Always "starting_balance": these are normalised, not historical. */
    basis: "starting_balance";
    averageRiskPercent: Decimal | null;
    largestRiskPercent: Decimal | null;
    unknownRiskTrades: number;
  };
  /** Records left out of the calculations, with reasons. */
  excluded: { id: string; reason: "invalid_date" | "missing_amount" }[];
}

const ADHERENCE_LABEL: Record<Exclude<RuleAdherence, "not_assessed">, string> = {
  followed: "Followed plan",
  partial: "Partly followed",
  violated: "Broke plan",
};

export function buildJournalAnalytics(
  input: DemoTrade[],
  startingBalance: string | null,
  options: AnalyticsOptions = {},
): JournalAnalytics {
  const timeZone = options.timeZone && isValidTimeZone(options.timeZone) ? options.timeZone : "UTC";
  const cashflows = options.cashflows ?? [];
  const start = parseMoney(startingBalance);

  // Records with an unusable date or amount are excluded and reported, never guessed.
  const timeline = buildAccountTimeline(
    startingBalance ?? "0",
    input.map((t) => ({ id: t.id, closedAt: t.closedAt, netPnl: t.netPnl })),
    cashflows,
  );
  const excluded = timeline.excluded;
  const excludedIds = new Set(excluded.map((e) => e.id));
  const valid = sortTrades(input.filter((t) => !excludedIds.has(t.id)), timeZone);

  const summary = summarizeClosedTrades(valid.map((t) => ({ netPnl: t.netPnl, initialRisk: t.initialRisk })));
  const drawdown = maxRealizedDrawdown(startingBalance ?? "0", valid.map((t) => t.netPnl));

  let running = start ?? new Decimal(0);
  const curve: { label: string; balance: number }[] = start ? [{ label: "Start", balance: start.toNumber() }] : [];
  const byDay = new Map<string, Decimal>();
  for (const t of valid) {
    running = running.plus(t.netPnl);
    curve.push({ label: shortDate(t.closedAt, timeZone), balance: running.toNumber() });
    const day = localDateKey(t.closedAt, timeZone);
    if (day) byDay.set(day, (byDay.get(day) ?? new Decimal(0)).plus(t.netPnl));
  }

  const last = valid.at(-1);
  const lastKey = last ? localDateKey(last.closedAt, timeZone) : null;
  const calendarMonth = lastKey ? { year: Number(lastKey.slice(0, 4)), month: Number(lastKey.slice(5, 7)) - 1 } : null;

  const assessed = valid.filter((t) => t.rule !== "not_assessed");
  const followed = assessed.filter((t) => t.rule === "followed").length;

  const adherence = group(
    assessed,
    (t) => t.rule,
    (k) => ADHERENCE_LABEL[k as Exclude<RuleAdherence, "not_assessed">],
  ).sort((a, b) => order(a.key) - order(b.key));

  const riskPcts = start
    ? valid.map((t) => riskPercent(t.initialRisk, start)).filter((v): v is Decimal => v !== null)
    : [];
  const averageRiskPercent = riskPcts.length ? riskPcts.reduce((acc, v) => acc.plus(v), new Decimal(0)).div(riskPcts.length) : null;
  const largestRiskPercent = riskPcts.length ? Decimal.max(...riskPcts) : null;

  return {
    timeZone,
    startingBalance: start,
    realizedBalance: (start ?? new Decimal(0)).plus(summary.netPnl),
    accountBalance: timeline.endingBalance,
    summary,
    drawdown,
    curve,
    byDay,
    calendarMonth,
    adherence,
    adherenceRate: assessed.length ? new Decimal(followed).div(assessed.length) : null,
    assessedTrades: assessed.length,
    strategies: group(valid, (t) => t.strategy, (k) => k),
    instruments: group(valid, (t) => t.instrument, (k) => k),
    risk: {
      basis: "starting_balance",
      averageRiskPercent,
      largestRiskPercent,
      unknownRiskTrades: valid.filter((t) => t.initialRisk === null).length,
    },
    excluded,
  };
}

/** Sorts by close instant, then id, so the curve and drawdown are deterministic. */
function sortTrades(trades: DemoTrade[], timeZone: string): DemoTrade[] {
  void timeZone; // ordering uses the instant itself, independent of display timezone
  return [...trades].sort((a, b) => (a.closedAt === b.closedAt ? a.id.localeCompare(b.id) : a.closedAt.localeCompare(b.closedAt)));
}

function group(trades: DemoTrade[], keyOf: (t: DemoTrade) => string, labelOf: (k: string) => string): GroupRow[] {
  const map = new Map<string, DemoTrade[]>();
  for (const t of trades) {
    const k = keyOf(t);
    map.set(k, [...(map.get(k) ?? []), t]);
  }
  return [...map.entries()]
    .map(([key, list]) => {
      const s = summarizeClosedTrades(list.map((t) => ({ netPnl: t.netPnl, initialRisk: t.initialRisk })));
      return { key, label: labelOf(key), trades: list.length, winRate: s.winRate, net: s.netPnl, averageR: s.averageR };
    })
    .sort((a, b) => b.trades - a.trades || a.label.localeCompare(b.label));
}

function order(rule: string) {
  return { followed: 0, partial: 1, violated: 2 }[rule] ?? 3;
}

function shortDate(iso: string, timeZone: string) {
  const key = localDateKey(iso, timeZone);
  if (!key) return "Invalid date";
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
}
