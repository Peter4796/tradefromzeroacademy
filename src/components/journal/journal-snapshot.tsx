import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buildJournalAnalytics } from "@/lib/journal/analytics";
import { DEMO_ACCOUNT, DEMO_TRADES } from "@/lib/journal/demo-data";
import { formatMoney } from "@/lib/format";
import { BalanceChart } from "./balance-chart";
import { KpiGrid } from "./analytics-panels";

/** Compact, server-rendered teaser for the homepage. The full interactive workspace is on /journal. */
export function JournalSnapshot() {
  const a = buildJournalAnalytics(DEMO_TRADES, DEMO_ACCOUNT.startingBalance);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="demo">Illustrative sample data</Badge>
        <span className="text-xs text-slate-500">Fictional account, not a real trader’s results</span>
      </div>
      <KpiGrid a={a} compact />
      <div className="rounded-lg border border-ivory-300 bg-ivory-50 p-4 sm:p-5">
        <p className="mb-2 text-sm font-medium text-navy-950">Realized balance</p>
        <BalanceChart
          data={a.curve}
          ariaLabel={`Realized balance moved from ${formatMoney(a.startingBalance, DEMO_ACCOUNT.currency)} to ${formatMoney(a.realizedBalance, DEMO_ACCOUNT.currency)} across ${a.summary.totalTrades} illustrative trades.`}
        />
      </div>
      <ButtonLink href="/journal#workspace" variant="outline" className="w-full sm:w-auto">
        Open the interactive demo
      </ButtonLink>
    </div>
  );
}
