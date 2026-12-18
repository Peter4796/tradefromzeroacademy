import { screenshotUploadsEnabled } from "@/lib/journal/attachments-policy";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Decimal from "decimal.js";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { TradeForm } from "@/components/journal/trade-form";
import { AttachmentPanel } from "@/components/journal/attachment-panel";
import { StateForm } from "@/components/auth/state-form";
import { LABEL } from "@/components/auth/styles";
import { deleteTradeAction, updateTradeAction } from "@/app/actions/journal";
import { getOwnedTrade } from "@/lib/journal/trades-service";
import { listAttachments } from "@/lib/journal/attachments-service";
import { MAX_ATTACHMENTS_PER_TRADE } from "@/lib/journal/attachments-policy";
import { journalContext, displayMoney } from "@/lib/journal/page-context";
import { utcToZonedLocal } from "@/lib/journal/time";
import { TZ_COOKIE } from "@/lib/journal/timezone";
import { BEHAVIOUR_FLAGS } from "@/lib/journal/trade-input";

export const metadata = { title: "Trade detail", robots: { index: false, follow: false } };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export default async function TradeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return null;
  const { id } = await params;
  const db = await getDb();
  const view = await getOwnedTrade(db, user.userId, id);
  if (!view) notFound();
  const ctx = await journalContext(db, user.userId, (await cookies()).get(TZ_COOKIE)?.value);
  const shots = await listAttachments(db, user.userId, id);
  const t = view.trade;
  const tz = ctx.timezone;
  const flags = Object.fromEntries(BEHAVIOUR_FLAGS.map((f) => [f.key, t[f.key] === true ? "yes" : t[f.key] === false ? "no" : ""]));
  const accounts = ctx.accounts.filter((a) => !a.archived || a.id === t.accountId).map(({ id: aid, name, currency }) => ({ id: aid, name, currency }));
  const pnl = t.netPnl ? new Decimal(t.netPnl) : null;

  return (
    <Container className="py-10 sm:py-14">
      <Link href="/dashboard/trades" className="text-sm font-medium text-navy-950 underline underline-offset-4">Back to trade history</Link>
      <h1 className="mt-4 font-serif text-3xl text-navy-950 sm:text-4xl">{t.instrument} {t.direction === "long" ? "buy" : "sell"}</h1>
      <p className="mt-3 text-base text-slate-700">
        Closed {t.closedAt ? utcToZonedLocal(t.closedAt, tz).replace("T", " ") : "not recorded"} ({tz}) · {view.accountName} ({view.accountCurrency}) ·
        Net P&amp;L{" "}
        <span className={`font-medium tabular-nums ${pnl && pnl.gt(0) ? "text-positive" : pnl && pnl.lt(0) ? "text-negative" : "text-navy-950"}`}>
          {displayMoney(t.netPnl)} {view.accountCurrency}
        </span>
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Net is {t.netSource === "computed" ? "calculated from gross P&L and costs" : "the figure you entered"}. Costs are not subtracted a second time.
      </p>

      <section aria-labelledby="edit-title" className="mt-8 max-w-3xl rounded-lg border border-ivory-300 bg-white p-6">
        <h2 id="edit-title" className="font-serif text-xl text-navy-950">Edit this trade</h2>
        <p className="mt-2 text-sm text-slate-700">If someone else changes this trade while you edit, saving is refused so nothing is overwritten.</p>
        <div className="mt-5">
          <TradeForm
            mode="edit"
            action={updateTradeAction}
            accounts={accounts}
            strategies={ctx.strategies}
            suggestions={ctx.suggestions}
            timezone={tz}
            tradeId={t.id}
            version={t.version}
            detailsOpen
            flags={flags}
            initial={{
              accountId: t.accountId,
              instrument: t.instrument,
              side: t.direction === "long" ? "buy" : "sell",
              closedLocal: t.closedAt ? utcToZonedLocal(t.closedAt, tz) : "",
              openedLocal: t.openedAt ? utcToZonedLocal(t.openedAt, tz) : "",
              netPnl: str(t.netPnl),
              grossPnl: str(t.grossPnl),
              commission: str(t.commission),
              swap: str(t.swap),
              otherCosts: str(t.fees),
              entryPrice: str(t.entryPrice),
              exitPrice: str(t.exitPrice),
              quantity: str(t.quantity),
              stopPrice: str(t.stopPrice),
              takePrice: str(t.takePrice),
              plannedRisk: str(t.initialRisk),
              strategyId: view.strategyId ?? "",
              session: str(t.session),
              timeframe: str(t.timeframe),
              emotionalState: str(t.emotionalState),
              planFollowed: t.planFollowed === true ? "yes" : t.planFollowed === false ? "no" : "",
              mistakes: str(t.mistakes),
              lessons: str(t.lessons),
              notes: str(t.notes),
              tags: view.tags.join(", "),
            }}
          />
        </div>
      </section>

      <section aria-labelledby="shots-title" className="mt-10 max-w-3xl rounded-lg border border-ivory-300 bg-white p-6">
        <h2 id="shots-title" className="font-serif text-xl text-navy-950">Screenshots</h2>
        <p className="mt-2 text-sm text-slate-700">Private to you. Only you can open these images.</p>
        <div className="mt-5">
          <AttachmentPanel tradeId={t.id} uploadsEnabled={screenshotUploadsEnabled()} limit={MAX_ATTACHMENTS_PER_TRADE} attachments={shots.map((a) => ({ id: a.id, kind: a.kind, displayName: a.displayName }))} />
        </div>
      </section>

      <section aria-labelledby="delete-title" className="mt-10 max-w-3xl rounded-lg border border-ivory-300 bg-white p-6">
        <h2 id="delete-title" className="font-serif text-xl text-navy-950">Delete this trade</h2>
        <p className="mt-2 text-sm text-slate-700">Deleting removes the trade, its tags and its screenshots. This cannot be undone.</p>
        <div className="mt-5">
          <StateForm action={deleteTradeAction} label="Delete this trade" submitLabel="Delete trade" pendingLabel="Deleting">
            <input type="hidden" name="tradeId" value={t.id} />
            <div className="flex items-start gap-3">
              <input id="confirm" name="confirm" type="checkbox" value="yes" className="mt-1 h-4 w-4" />
              <label htmlFor="confirm" className={LABEL}>I understand this permanently deletes this trade and its screenshots.</label>
            </div>
          </StateForm>
        </div>
      </section>
    </Container>
  );
}
