/**
 * ILLUSTRATIVE SAMPLE DATA. These trades belong to a fictional demonstration
 * account. They are not a real trader's results and must never be presented as
 * performance. The journal's real data path (P3/P4) is entirely separate.
 */
export type RuleAdherence = "followed" | "partial" | "violated" | "not_assessed";

export interface DemoTrade {
  id: string;
  instrument: string;
  direction: "long" | "short";
  /** Net P&L in USD after costs. */
  netPnl: string;
  /** Initial monetary risk in USD. Null means unknown. */
  initialRisk: string | null;
  closedAt: string;
  rule: RuleAdherence;
  strategy: string;
}

export const DEMO_ACCOUNT = {
  name: "Demonstration account: Gold and FX",
  currency: "USD",
  startingBalance: "10000",
} as const;

export const DEMO_TRADES: DemoTrade[] = [
  { id: "d01", instrument: "XAUUSD", direction: "long", netPnl: "240", initialRisk: "100", closedAt: "2026-12-01T14:20:00Z", rule: "followed" , strategy: "Trend pullback" },
  { id: "d02", instrument: "EURUSD", direction: "short", netPnl: "-95", initialRisk: "100", closedAt: "2026-12-01T18:05:00Z", rule: "followed" , strategy: "Range fade" },
  { id: "d03", instrument: "XAUUSD", direction: "short", netPnl: "-100", initialRisk: "100", closedAt: "2026-12-02T13:45:00Z", rule: "partial" , strategy: "Breakout retest" },
  { id: "d04", instrument: "XAUUSD", direction: "long", netPnl: "180", initialRisk: "100", closedAt: "2026-12-03T09:55:00Z", rule: "followed" , strategy: "Trend pullback" },
  { id: "d05", instrument: "NAS100", direction: "long", netPnl: "-150", initialRisk: "150", closedAt: "2026-12-03T16:30:00Z", rule: "violated" , strategy: "Breakout retest" },
  { id: "d06", instrument: "EURUSD", direction: "long", netPnl: "60", initialRisk: "100", closedAt: "2026-12-04T11:10:00Z", rule: "followed" , strategy: "Range fade" },
  { id: "d07", instrument: "XAUUSD", direction: "long", netPnl: "-105", initialRisk: "100", closedAt: "2026-12-07T15:00:00Z", rule: "violated" , strategy: "Breakout retest" },
  { id: "d08", instrument: "XAUUSD", direction: "short", netPnl: "310", initialRisk: "120", closedAt: "2026-12-07T19:40:00Z", rule: "followed" , strategy: "Trend pullback" },
  { id: "d09", instrument: "GBPUSD", direction: "short", netPnl: "-40", initialRisk: null, closedAt: "2026-12-08T10:25:00Z", rule: "not_assessed" , strategy: "Unassigned" },
  { id: "d10", instrument: "XAUUSD", direction: "long", netPnl: "0", initialRisk: "100", closedAt: "2026-12-08T14:50:00Z", rule: "partial" , strategy: "Range fade" },
  { id: "d11", instrument: "EURUSD", direction: "long", netPnl: "130", initialRisk: "100", closedAt: "2026-12-09T08:35:00Z", rule: "followed" , strategy: "Trend pullback" },
  { id: "d12", instrument: "XAUUSD", direction: "short", netPnl: "-220", initialRisk: "100", closedAt: "2026-12-09T17:15:00Z", rule: "violated" , strategy: "Breakout retest" },
  { id: "d13", instrument: "XAUUSD", direction: "long", netPnl: "95", initialRisk: "100", closedAt: "2026-12-10T12:00:00Z", rule: "followed" , strategy: "Trend pullback" },
  { id: "d14", instrument: "NAS100", direction: "short", netPnl: "175", initialRisk: "150", closedAt: "2026-12-10T15:45:00Z", rule: "followed" , strategy: "Breakout retest" },
  { id: "d15", instrument: "XAUUSD", direction: "long", netPnl: "-100", initialRisk: "100", closedAt: "2026-12-11T09:20:00Z", rule: "partial" , strategy: "Range fade" },
  { id: "d16", instrument: "EURUSD", direction: "short", netPnl: "85", initialRisk: "100", closedAt: "2026-12-11T13:10:00Z", rule: "followed" , strategy: "Range fade" },
];
