/**
 * Journal analytics. Pure functions over closed trades: no framework, no I/O.
 * Used by the public demonstration workspace now and by the live journal later,
 * so the numbers a visitor sees are produced by the same code that will run for members.
 */
import Decimal from "decimal.js";
import {
  maxRealizedDrawdown,
  riskPercent,
  summarizeClosedTrades,
  type TradeSummary,
} from "@/lib/finance/trade-metrics";
import type { DemoTrade, RuleAdherence } from "./demo-data";

export interface GroupRow {
  key: string;
  label: string;
  trades: number;
  winRate: Decimal | null;
  net: Decimal;
  averageR: Decimal | null;
}

export interface JournalAnalytics {
  startingBalance: Decimal;
  realizedBalance: Decimal;
  summary: TradeSummary;
  drawdown: ReturnType<typeof maxRealizedDrawdown>;
  curve: { label: string; balance: number }[];
  byDay: Map<string, Decimal>;
  /** Month to show in the calendar: the month of the latest trade, or null when there are none. */
  calendarMonth: { year: number; month: number } | null;
  adherence: GroupRow[];
  adherenceRate: Decimal | null;
  assessedTrades: number;
  strategies: GroupRow[];
  instruments: GroupRow[];
  risk: {
    averageRiskPercent: Decimal | null;
    largestRiskPercent: Decimal | null;
    unknownRiskTrades: number;
  };
}

const ADHERENCE_LABEL: Record<Exclude<RuleAdherence, "not_assessed">, string> = {
  followed: "Followed plan",
  partial: "Partly followed",
  violated: "Broke plan",
};

/** Sorts closed trades by close time, then id, so the curve and drawdown are deterministic. */
function sortTrades(trades: DemoTrade[]): DemoTrade[] {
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

export function buildJournalAnalytics(input: DemoTrade[], startingBalance: string): JournalAnalytics {
  const trades = sortTrades(input);
  const start = new Decimal(startingBalance);
  const summary = summarizeClosedTrades(trades.map((t) => ({ netPnl: t.netPnl, initialRisk: t.initialRisk })));
  const drawdown = maxRealizedDrawdown(start, trades.map((t) => t.netPnl));

  let running = start;
  const curve = [{ label: "Start", balance: start.toNumber() }];
  const byDay = new Map<string, Decimal>();
  for (const t of trades) {
    running = running.plus(t.netPnl);
    curve.push({ label: shortDate(t.closedAt), balance: running.toNumber() });
    const day = t.closedAt.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? new Decimal(0)).plus(t.netPnl));
  }

  const last = trades.at(-1);
  const calendarMonth = last ? { year: Number(last.closedAt.slice(0, 4)), month: Number(last.closedAt.slice(5, 7)) - 1 } : null;

  const assessed = trades.filter((t) => t.rule !== "not_assessed");
  const followed = assessed.filter((t) => t.rule === "followed").length;

  const adherence = group(
    assessed,
    (t) => t.rule,
    (k) => ADHERENCE_LABEL[k as Exclude<RuleAdherence, "not_assessed">],
  ).sort((a, b) => order(a.key) - order(b.key));

  const riskPcts = trades
    .map((t) => riskPercent(t.initialRisk, start))
    .filter((v): v is Decimal => v !== null);
  const averageRiskPercent = riskPcts.length ? riskPcts.reduce((acc, v) => acc.plus(v), new Decimal(0)).div(riskPcts.length) : null;
  const largestRiskPercent = riskPcts.length ? Decimal.max(...riskPcts) : null;

  return {
    startingBalance: start,
    realizedBalance: start.plus(summary.netPnl),
    summary,
    drawdown,
    curve,
    byDay,
    calendarMonth,
    adherence,
    adherenceRate: assessed.length ? new Decimal(followed).div(assessed.length) : null,
    assessedTrades: assessed.length,
    strategies: group(trades, (t) => t.strategy, (k) => k),
    instruments: group(trades, (t) => t.instrument, (k) => k),
    risk: {
      averageRiskPercent,
      largestRiskPercent,
      unknownRiskTrades: trades.filter((t) => t.initialRisk === null).length,
    },
  };
}

function order(rule: string) {
  return { followed: 0, partial: 1, violated: 2 }[rule] ?? 3;
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
}

