import Link from "next/link";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { cashBalance, listAccounts, ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/accounts/service";
import { listCashFlows } from "@/lib/accounts/service";
import { formatDecimalMoney } from "@/lib/format";
import { Decimal } from "decimal.js";
import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Overview", robots: { index: false, follow: false } };

export default async function OverviewPage() {
  const user = await currentUser();
  if (!user) return null;
  const db = await getDb();
  const accounts = await listAccounts(db, user.userId);

  const summaries = await Promise.all(
    accounts.map(async (a) => {
      const flows = (await listCashFlows(db, user.userId, a.id)) ?? [];
      return { account: a, balance: cashBalance(a.startingBalance, flows) };
    }),
  );

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Overview</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        Your accounts and what you have recorded. Trade results appear here once trade entry is available in a later phase.
      </p>

      {accounts.length === 0 ? (
        <section aria-labelledby="empty-title" className="mt-8 rounded-lg border border-dashed border-ivory-300 bg-white p-6 sm:p-8">
          <h2 id="empty-title" className="font-serif text-xl text-navy-950">No accounts yet</h2>
          <p className="mt-2 text-base text-slate-700">
            Add a trading account to start. Choose live, demonstration, prop firm or backtest. A demonstration account is
            marked as one everywhere and is never mixed with live records.
          </p>
          <div className="mt-5">
            <ButtonLink href="/dashboard/accounts">Add an account</ButtonLink>
          </div>
        </section>
      ) : (
        <section aria-labelledby="accounts-title" className="mt-8">
          <h2 id="accounts-title" className="font-serif text-xl text-navy-950">Your accounts</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {summaries.map(({ account, balance }) => (
              <li key={account.id} className="rounded-lg border border-ivory-300 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/dashboard/accounts/${account.id}`} className="font-medium text-navy-950 underline underline-offset-4">
                    {account.name}
                  </Link>
                  <span className="text-xs uppercase tracking-wider text-slate-600">{ACCOUNT_TYPE_LABELS[account.type as AccountType]}</span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-slate-600">Starting balance</dt>
                    <dd className="num font-medium text-navy-950">{formatDecimalMoney(new Decimal(account.startingBalance), account.currency)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-600">Cash balance</dt>
                    <dd className="num font-medium text-navy-950">{formatDecimalMoney(balance, account.currency)}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs text-slate-600">Cash balance includes deposits and withdrawals only. Trading profit is not yet recorded.</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
}
