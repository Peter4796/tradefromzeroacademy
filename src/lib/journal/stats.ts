/**
 * Journal analytics. Pure functions over closed trades. Results are built on src/lib/finance (no second
 * implementation of the same formulas). Methodology: docs/FINANCIAL_CALCULATIONS.md and docs/P4_JOURNAL_DESIGN.md.
 *
 * Unknown stays unknown: a group or value with no data is null, never zero. Groups below MIN_SAMPLE trades are
 * flagged, because a small sample is not evidence of an edge.
 */
import Decimal from "decimal.js";
import { summarizeClosedTrades, maxRealizedDrawdown, parseMoney, type TradeSummary, type DrawdownResult } from "@/lib/finance/trade-metrics";
import { buildAccountTimeline, type AccountTimeline, type CashFlow } from "@/lib/finance/account-timeline";
import { localDateKey } from "@/lib/finance/dates";
import type { FlagKey } from "./trade-input";

export const MIN_SAMPLE = 30;

export interface JournalTrade {
  id: string;
  instrument: string;
  direction: "long" | "short";
  closedAt: Date;
  netPnl: string;
  initialRisk: string | null;
  session: string | null;
  strategyName: string | null;
  planFollowed: boolean | null;
  emotionalState: string | null;
  flags: Record<FlagKey, boolean | null>;
}

function sorted(trades: JournalTrade[]): JournalTrade[] {
  return [...trades].sort((a, b) => a.closedAt.getTime() - b.closedAt.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function summary(trades: JournalTrade[]): TradeSummary {
  return summarizeClosedTrades(trades.map((t) => ({ netPnl: t.netPnl, initialRisk: t.initialRisk })));
}

export interface CurvePoint {
  at: string;
  /** Cumulative closed net P&L, in account currency. */
  cumulative: string;
}

export interface DashboardStats {
  summary: TradeSummary;
  /** Cumulative net P&L after each close. Empty when there are no trades. */
  curve: CurvePoint[];
  /** Closed-trade drawdown. Null when no starting balance is recorded. Not intraday or mark-to-market. */
  drawdown: DrawdownResult | null;
  /** Real balance including cash flows. Null when no starting balance is recorded. */
  timeline: AccountTimeline | null;
}

export function dashboardStats(input: {
  trades: JournalTrade[];
  startingBalance: string | null;
  cashFlows?: CashFlow[];
}): DashboardStats {
  const trades = sorted(input.trades);
  const start = parseMoney(input.startingBalance);
  const hasStart = start !== null && start.gt(0);

  let running = new Decimal(0);
  const curve: CurvePoint[] = trades.map((t) => {
    running = running.plus(t.netPnl);
    return { at: t.closedAt.toISOString(), cumulative: running.toFixed(4) };
  });

  const timeline = hasStart
    ? buildAccountTimeline(
        input.startingBalance as string,
        trades.map((t) => ({ id: t.id, closedAt: t.closedAt.toISOString(), netPnl: t.netPnl })),
        input.cashFlows ?? [],
      )
    : null;

  return {
    summary: summary(trades),
    curve,
    drawdown: hasStart ? maxRealizedDrawdown(input.startingBalance as string, trades.map((t) => t.netPnl)) : null,
    timeline,
  };
}

export interface BreakdownRow {
  /** Null is the "not recorded" group. It is never merged with a real category. */
  key: string | null;
  summary: TradeSummary;
  smallSample: boolean;
}

/** Groups trades by a key, most trades first. Trades whose key is null form their own "not recorded" row. */
export function breakdown(trades: JournalTrade[], keyOf: (t: JournalTrade) => string | null): BreakdownRow[] {
  const groups = new Map<string | null, JournalTrade[]>();
  for (const t of trades) {
    const k = keyOf(t);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  return [...groups.entries()]
    .map(([key, list]) => ({ key, summary: summary(list), smallSample: list.length < MIN_SAMPLE }))
    .sort((a, b) => b.summary.totalTrades - a.summary.totalTrades || (a.key ?? "~").localeCompare(b.key ?? "~"));
}

export function sessionBreakdown(trades: JournalTrade[]) {
  return breakdown(trades, (t) => t.session);
}

export function instrumentBreakdown(trades: JournalTrade[]) {
  return breakdown(trades, (t) => t.instrument);
}

export function strategyBreakdown(trades: JournalTrade[]) {
  return breakdown(trades, (t) => t.strategyName);
}

export function adherenceBreakdown(trades: JournalTrade[]) {
  return breakdown(trades, (t) => (t.planFollowed === null ? null : t.planFollowed ? "Followed" : "Not followed"));
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Weekday of a trade's close in the display timezone. Null when the instant or zone is invalid. */
export function weekdayName(t: JournalTrade, timeZone: string): string | null {
  const key = localDateKey(t.closedAt.toISOString(), timeZone);
  if (!key) return null;
  return WEEKDAYS[new Date(`${key}T12:00:00Z`).getUTCDay()];
}

export function weekdayBreakdown(trades: JournalTrade[], timeZone: string) {
  return breakdown(trades, (t) => weekdayName(t, timeZone));
}

export type FlagState = "yes" | "no" | "not_recorded";

/** Outcome for trades where a behavioural flag is yes, no, or not recorded. */
export function flagBreakdown(trades: JournalTrade[], flag: FlagKey): { state: FlagState; summary: TradeSummary; smallSample: boolean }[] {
  const states: FlagState[] = ["yes", "no", "not_recorded"];
  return states
    .map((state) => {
      const list = trades.filter((t) => {
        const v = t.flags[flag];
        return state === "yes" ? v === true : state === "no" ? v === false : v === null;
      });
      return { state, summary: summary(list), smallSample: list.length < MIN_SAMPLE };
    })
    .filter((row) => row.summary.totalTrades > 0);
}

export interface CalendarDay {
  /** YYYY-MM-DD in the display timezone. */
  date: string;
  inMonth: boolean;
  net: string;
  trades: number;
  wins: number;
  losses: number;
  breakevens: number;
}

export interface CalendarWeek {
  days: CalendarDay[];
  /** Totals for the days of this week that fall in the displayed month. */
  net: string;
  trades: number;
}

export interface CalendarMonth {
  year: number;
  month: number;
  weeks: CalendarWeek[];
  net: string;
  trades: number;
  profitableDays: number;
  losingDays: number;
  breakevenDays: number;
}

/** Monday-first calendar for one month, in the display timezone. Days outside the month are shown but not counted. */
export function calendarMonth(trades: JournalTrade[], timeZone: string, year: number, month: number): CalendarMonth {
  const byDay = new Map<string, JournalTrade[]>();
  for (const t of trades) {
    const key = localDateKey(t.closedAt.toISOString(), timeZone);
    if (key) byDay.set(key, [...(byDay.get(key) ?? []), t]);
  }

  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells = Math.ceil((leading + daysInMonth) / 7) * 7;

  const weeks: CalendarWeek[] = [];
  let monthNet = new Decimal(0);
  let monthTrades = 0;
  let profitable = 0;
  let losing = 0;
  let breakeven = 0;

  for (let w = 0; w < cells / 7; w++) {
    const days: CalendarDay[] = [];
    let weekNet = new Decimal(0);
    let weekTrades = 0;
    for (let d = 0; d < 7; d++) {
      const offset = w * 7 + d - leading;
      const cell = new Date(Date.UTC(year, month - 1, 1 + offset));
      const date = `${cell.getUTCFullYear()}-${String(cell.getUTCMonth() + 1).padStart(2, "0")}-${String(cell.getUTCDate()).padStart(2, "0")}`;
      const inMonth = cell.getUTCMonth() === month - 1 && cell.getUTCFullYear() === year;
      const list = byDay.get(date) ?? [];
      const s = summary(list);
      days.push({
        date,
        inMonth,
        net: s.netPnl.toFixed(4),
        trades: s.totalTrades,
        wins: s.wins,
        losses: s.losses,
        breakevens: s.breakevens,
      });
      if (inMonth && list.length > 0) {
        monthNet = monthNet.plus(s.netPnl);
        monthTrades += s.totalTrades;
        weekNet = weekNet.plus(s.netPnl);
        weekTrades += s.totalTrades;
        if (s.netPnl.gt(0)) profitable++;
        else if (s.netPnl.lt(0)) losing++;
        else breakeven++;
      }
    }
    weeks.push({ days, net: weekNet.toFixed(4), trades: weekTrades });
  }

  return { year, month, weeks, net: monthNet.toFixed(4), trades: monthTrades, profitableDays: profitable, losingDays: losing, breakevenDays: breakeven };
}
