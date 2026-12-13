import { DEMO_ACCOUNT, DEMO_TRADES, type DemoTrade } from "./demo-data";
import { maxRealizedDrawdown, summarizeClosedTrades, classifyOutcome } from "@/lib/finance/trade-metrics";
import Decimal from "decimal.js";

/** Derives every figure shown in the demonstration preview from the sample trades. */
export function getDemoAnalytics() {
  const trades = DEMO_TRADES;
  const summary = summarizeClosedTrades(trades.map((t) => ({ netPnl: t.netPnl, initialRisk: t.initialRisk })));
  const start = new Decimal(DEMO_ACCOUNT.startingBalance);
  const realizedBalance = start.plus(summary.netPnl);
  const drawdown = maxRealizedDrawdown(
    start,
    trades.map((t) => t.netPnl),
  );

  // Cumulative realized balance after each closed trade, for the balance curve.
  let running = start;
  const curve = [{ label: "Start", balance: start.toNumber() }];
  for (const t of trades) {
    running = running.plus(t.netPnl);
    curve.push({ label: shortDate(t.closedAt), balance: running.toNumber() });
  }

  // Rule adherence, counting only trades where adherence was assessed.
  const assessed = trades.filter((t) => t.rule !== "not_assessed");
  const followed = assessed.filter((t) => t.rule === "followed").length;
  const adherenceRate = assessed.length > 0 ? new Decimal(followed).div(assessed.length) : null;

  // Performance by instrument (sample size shown alongside, per the blueprint).
  const byInstrument = groupBy(trades, (t) => t.instrument).map(([instrument, list]) => {
    const s = summarizeClosedTrades(list.map((t) => ({ netPnl: t.netPnl, initialRisk: t.initialRisk })));
    return { instrument, trades: list.length, net: s.netPnl, winRate: s.winRate };
  });

  // Daily net P&L for the calendar preview.
  const byDay = new Map<string, Decimal>();
  for (const t of trades) {
    const day = t.closedAt.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? new Decimal(0)).plus(t.netPnl));
  }

  const outcomes = trades.reduce(
    (acc, t) => {
      acc[classifyOutcome(t.netPnl)]++;
      return acc;
    },
    { win: 0, loss: 0, breakeven: 0 },
  );

  return {
    account: DEMO_ACCOUNT,
    summary,
    realizedBalance,
    drawdown,
    curve,
    adherenceRate,
    assessedTrades: assessed.length,
    byInstrument,
    byDay,
    outcomes,
    trades,
  };
}

export type DemoAnalytics = ReturnType<typeof getDemoAnalytics>;

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
}

function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    map.set(k, [...(map.get(k) ?? []), item]);
  }
  return [...map.entries()];
}

export type { DemoTrade };
