/**
 * Account balance over time, including deposits and withdrawals.
 *
 * Two different series are kept on purpose:
 * - `balance` is the real account balance. It includes cash movements.
 * - Trading performance (drawdown, returns) is measured from realized trade P&L only,
 *   so a deposit cannot hide a loss and a withdrawal cannot create a fake drawdown.
 */
import Decimal from "decimal.js";
import { maxRealizedDrawdown, parseMoney, type MoneyInput, type DrawdownResult } from "./trade-metrics";
import { parseInstant } from "./dates";

export interface TimedTrade {
  id: string;
  closedAt: string;
  netPnl: MoneyInput | null;
}

export interface CashFlow {
  id: string;
  occurredAt: string;
  kind: "deposit" | "withdrawal";
  /** Positive magnitude. The kind gives the direction. */
  amount: MoneyInput | null;
}

export interface TimelinePoint {
  id: string;
  at: string;
  kind: "trade" | "deposit" | "withdrawal";
  /** Real account balance after this event. */
  balance: Decimal;
}

export interface AccountTimeline {
  startingBalance: Decimal | null;
  /** Balance including deposits and withdrawals. */
  points: TimelinePoint[];
  /** Trading performance drawdown, from trade P&L only. */
  drawdown: DrawdownResult;
  /** Records left out of the calculation, with a reason. Never silently dropped. */
  excluded: { id: string; reason: "invalid_date" | "missing_amount" }[];
  /** Balance at the end of the series, or null if the starting balance is invalid. */
  endingBalance: Decimal | null;
}

interface Event {
  id: string;
  at: Date;
  atIso: string;
  kind: TimelinePoint["kind"];
  delta: Decimal;
  pnl: Decimal | null;
}

export function buildAccountTimeline(
  startingBalance: MoneyInput,
  trades: TimedTrade[],
  cashflows: CashFlow[] = [],
): AccountTimeline {
  const start = parseMoney(startingBalance);
  const excluded: AccountTimeline["excluded"] = [];
  const events: Event[] = [];

  for (const t of trades) {
    const at = parseInstant(t.closedAt);
    const pnl = parseMoney(t.netPnl);
    if (!at) excluded.push({ id: t.id, reason: "invalid_date" });
    else if (pnl === null) excluded.push({ id: t.id, reason: "missing_amount" });
    else events.push({ id: t.id, at, atIso: t.closedAt, kind: "trade", delta: pnl, pnl });
  }

  for (const c of cashflows) {
    const at = parseInstant(c.occurredAt);
    const amount = parseMoney(c.amount);
    if (!at) excluded.push({ id: c.id, reason: "invalid_date" });
    else if (amount === null || amount.lt(0)) excluded.push({ id: c.id, reason: "missing_amount" });
    else {
      const signed = c.kind === "deposit" ? amount : amount.neg();
      events.push({ id: c.id, at, atIso: c.occurredAt, kind: c.kind, delta: signed, pnl: null });
    }
  }

  events.sort((a, b) => a.at.getTime() - b.at.getTime() || a.id.localeCompare(b.id));

  const tradePnls = events.filter((e) => e.pnl !== null).map((e) => e.pnl as Decimal);
  const drawdown = maxRealizedDrawdown(startingBalance, tradePnls);

  if (start === null) {
    return { startingBalance: null, points: [], drawdown, excluded, endingBalance: null };
  }

  let balance = start;
  const points: TimelinePoint[] = events.map((e) => {
    balance = balance.plus(e.delta);
    return { id: e.id, at: e.atIso, kind: e.kind, balance };
  });

  return { startingBalance: start, points, drawdown, excluded, endingBalance: balance };
}
