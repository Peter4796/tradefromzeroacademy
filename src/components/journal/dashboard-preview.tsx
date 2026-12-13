import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatPercent, formatR, formatRatio } from "@/lib/format";
import { getDemoAnalytics } from "@/lib/journal/demo-analytics";
import { BalanceChart } from "./balance-chart";
import { CalendarPreview } from "./calendar-preview";
import { cn } from "@/lib/utils";

/**
 * Analytics preview. Every figure is derived from illustrative sample trades by the
 * same calculation engine that the live journal will use.
 */
export function DashboardPreview() {
  const a = getDemoAnalytics();
  const s = a.summary;
  const currency = a.account.currency;

  const kpis: { label: string; value: string; tone?: "positive" | "negative"; note: string }[] = [
    {
      label: "Realized balance",
      value: formatMoney(a.realizedBalance, currency),
      note: `From ${formatMoney(a.account.startingBalance, currency)} starting balance`,
    },
    {
      label: "Net trading P&L",
      value: formatMoney(s.netPnl, currency, { signed: true }),
      tone: s.netPnl.gt(0) ? "positive" : s.netPnl.lt(0) ? "negative" : undefined,
      note: `${s.totalTrades} closed trades`,
    },
    {
      label: "Win rate",
      value: formatPercent(s.winRate?.mul(100)),
      note: `${s.wins} wins, ${s.losses} losses, ${s.breakevens} breakeven`,
    },
    {
      label: "Profit factor",
      value: s.profitFactor ? formatRatio(s.profitFactor) : "—",
      note: "Gross profit divided by gross loss",
    },
    {
      label: "Expectancy per trade",
      value: formatMoney(s.monetaryExpectancy, currency, { signed: true }),
      tone: s.monetaryExpectancy && s.monetaryExpectancy.gt(0) ? "positive" : s.monetaryExpectancy && s.monetaryExpectancy.lt(0) ? "negative" : undefined,
      note: "Average net P&L per closed trade",
    },
    {
      label: "Average R",
      value: formatR(s.averageR),
      note: `From ${s.rEligibleTrades} of ${s.totalTrades} trades with a known risk`,
    },
    {
      label: "Max realized drawdown",
      value: formatMoney(a.drawdown.amount, currency),
      note: a.drawdown.percentOfPeak ? `${formatPercent(a.drawdown.percentOfPeak)} of peak realized balance` : "No decline from a peak",
    },
    {
      label: "Plan adherence",
      value: a.adherenceRate ? formatPercent(a.adherenceRate.mul(100), 0) : "—",
      note: `Followed plan on ${a.assessedTrades} assessed trades`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="demo">Illustrative sample data</Badge>
        <p className="text-sm text-slate-500">
          {a.account.name}. Not a real trader’s results. Your own analytics will use only your records.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4 sm:p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{k.label}</p>
            <p
              className={cn(
                "num mt-2 font-serif text-2xl sm:text-3xl",
                k.tone === "positive" && "text-positive",
                k.tone === "negative" && "text-negative",
                !k.tone && "text-navy-950",
              )}
            >
              {k.value}
            </p>
            <p className="mt-1.5 text-xs leading-snug text-slate-500">{k.note}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Realized balance curve</CardTitle>
            <CardDescription>Starting balance plus closed-trade P&L. Open trades are excluded.</CardDescription>
          </CardHeader>
          <CardContent>
            <BalanceChart
              data={a.curve}
              ariaLabel={`Realized balance rose from ${formatMoney(a.account.startingBalance)} to ${formatMoney(a.realizedBalance)} over ${s.totalTrades} illustrative trades.`}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Performance by instrument</CardTitle>
            <CardDescription>Sample sizes are shown. Small samples support few conclusions.</CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ivory-300 text-left text-xs uppercase tracking-wider text-slate-500">
                  <th scope="col" className="py-2 font-medium">Instrument</th>
                  <th scope="col" className="py-2 text-right font-medium">Trades</th>
                  <th scope="col" className="py-2 text-right font-medium">Win rate</th>
                  <th scope="col" className="py-2 text-right font-medium">Net P&L</th>
                </tr>
              </thead>
              <tbody>
                {a.byInstrument.map((row) => (
                  <tr key={row.instrument} className="border-b border-ivory-200">
                    <th scope="row" className="py-2.5 text-left font-medium text-navy-950">{row.instrument}</th>
                    <td className="num py-2.5 text-right">{row.trades}</td>
                    <td className="num py-2.5 text-right">{formatPercent(row.winRate?.mul(100), 0)}</td>
                    <td
                      className={cn(
                        "num py-2.5 text-right font-medium",
                        row.net.gt(0) ? "text-positive" : row.net.lt(0) ? "text-negative" : "text-navy-900",
                      )}
                    >
                      {formatMoney(row.net, currency, { signed: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Descriptive only. These differences do not establish that one instrument is better to trade.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <CalendarPreview year={2026} month={11} dailyPnl={a.byDay} />
        </CardContent>
      </Card>
    </div>
  );
}
