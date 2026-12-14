import Link from "next/link";
import { notFound } from "next/navigation";
import { Decimal } from "decimal.js";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { ACCOUNT_TYPE_LABELS, cashBalance, getOwnedAccount, listCashFlows, type AccountType } from "@/lib/accounts/service";
import { addCashFlowAction, setAccountStatusAction } from "@/app/actions/workspace";
import { StateForm } from "@/components/auth/state-form";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { Container } from "@/components/layout/container";
import { formatDecimalMoney } from "@/lib/format";

export const metadata = { title: "Account", robots: { index: false, follow: false } };

type Params = Promise<{ id: string }>;

export default async function AccountDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return null;
  const db = await getDb();
  const account = await getOwnedAccount(db, user.userId, id);
  // Another user's account and a missing account are indistinguishable, so both return the same 404.
  if (!account) notFound();
  const flows = (await listCashFlows(db, user.userId, id)) ?? [];
  const balance = cashBalance(account.startingBalance, flows);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <Container className="py-10 sm:py-14">
      <p className="text-sm text-slate-600">
        <Link href="/dashboard/accounts" className="underline underline-offset-4">Trading accounts</Link> / {account.name}
      </p>
      <h1 className="mt-3 font-serif text-3xl text-navy-950 sm:text-4xl">{account.name}</h1>
      <p className="mt-2 text-sm text-slate-700">
        {ACCOUNT_TYPE_LABELS[account.type as AccountType]} · {account.currency} · {account.status === "archived" ? "Archived" : "Active"}
        {account.type === "demo" ? " · Not a real account" : ""}
      </p>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-md border border-ivory-300 bg-white p-4">
          <dt className="text-sm text-slate-600">Starting balance</dt>
          <dd className="num mt-1 text-lg font-medium text-navy-950">{formatDecimalMoney(new Decimal(account.startingBalance), account.currency)}</dd>
        </div>
        <div className="rounded-md border border-ivory-300 bg-white p-4">
          <dt className="text-sm text-slate-600">Cash balance</dt>
          <dd className="num mt-1 text-lg font-medium text-navy-950">{formatDecimalMoney(balance, account.currency)}</dd>
        </div>
        <div className="rounded-md border border-ivory-300 bg-white p-4">
          <dt className="text-sm text-slate-600">Opened</dt>
          <dd className="mt-1 text-lg font-medium text-navy-950">{account.openedOn}</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-slate-600">
        Cash balance is the starting balance plus deposits and minus withdrawals. Trading profit is added in a later phase.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="flows-title" className="lg:col-span-7">
          <h2 id="flows-title" className="font-serif text-xl text-navy-950">Deposits and withdrawals</h2>
          {flows.length === 0 ? (
            <p className="mt-4 rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">None recorded.</p>
          ) : (
            <table className="mt-4 w-full border-separate border-spacing-0 text-sm">
              <caption className="sr-only">Cash flows for {account.name}</caption>
              <thead>
                <tr>
                  <th scope="col" className="border-b border-ivory-300 py-2 text-left font-medium text-slate-700">Date</th>
                  <th scope="col" className="border-b border-ivory-300 py-2 text-left font-medium text-slate-700">Type</th>
                  <th scope="col" className="border-b border-ivory-300 py-2 text-right font-medium text-slate-700">Amount</th>
                </tr>
              </thead>
              <tbody>
                {flows.map((f) => (
                  <tr key={f.id}>
                    <td className="border-b border-ivory-200 py-2">{f.occurredAt.toISOString().slice(0, 10)}</td>
                    <td className="border-b border-ivory-200 py-2 capitalize">{f.kind}</td>
                    <td className="num border-b border-ivory-200 py-2 text-right">
                      {f.kind === "withdrawal" ? "−" : "+"}
                      {formatDecimalMoney(new Decimal(f.amount), account.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="space-y-8 lg:col-span-5">
          <section aria-labelledby="add-flow-title" className="rounded-lg border border-ivory-300 bg-white p-6">
            <h2 id="add-flow-title" className="font-serif text-xl text-navy-950">Record a deposit or withdrawal</h2>
            <p className="mt-2 text-sm text-slate-700">These change the balance. They are never counted as trading profit.</p>
            <div className="mt-5">
              <StateForm action={addCashFlowAction} label="Record a deposit or withdrawal" submitLabel="Record" pendingLabel="Recording">
                <input type="hidden" name="accountId" value={account.id} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="kind" className={LABEL}>Type</label>
                    <select id="kind" name="kind" defaultValue="deposit" className={INPUT}>
                      <option value="deposit">Deposit</option>
                      <option value="withdrawal">Withdrawal</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="amount" className={LABEL}>Amount ({account.currency})</label>
                    <input id="amount" name="amount" inputMode="decimal" required className={INPUT} />
                  </div>
                </div>
                <div>
                  <label htmlFor="occurredAt" className={LABEL}>Date</label>
                  <input id="occurredAt" name="occurredAt" type="date" defaultValue={today} max={today} required className={INPUT} aria-describedby="date-hint" />
                  <p id="date-hint" className={HINT}>Recorded as the start of that day in UTC.</p>
                </div>
                <div>
                  <label htmlFor="note" className={LABEL}>Note (optional)</label>
                  <input id="note" name="note" maxLength={200} className={INPUT} />
                </div>
              </StateForm>
            </div>
          </section>

          <section aria-labelledby="status-title" className="rounded-lg border border-ivory-300 bg-white p-6">
            <h2 id="status-title" className="font-serif text-xl text-navy-950">Status</h2>
            <p className="mt-2 text-sm text-slate-700">Archiving hides nothing and deletes nothing. The records stay with the account.</p>
            <div className="mt-5">
              <StateForm action={setAccountStatusAction} label="Change account status" submitLabel={account.status === "archived" ? "Reactivate account" : "Archive account"} pendingLabel="Saving">
                <input type="hidden" name="accountId" value={account.id} />
                <input type="hidden" name="status" value={account.status === "archived" ? "active" : "archived"} />
              </StateForm>
            </div>
          </section>
        </div>
      </div>
    </Container>
  );
}
