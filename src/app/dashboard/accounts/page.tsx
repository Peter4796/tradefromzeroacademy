import Link from "next/link";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { ACCOUNT_TYPE_LABELS, listAccounts, type AccountType } from "@/lib/accounts/service";
import { createAccountAction } from "@/app/actions/workspace";
import { StateForm } from "@/components/auth/state-form";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { Container } from "@/components/layout/container";

export const metadata = { title: "Trading accounts", robots: { index: false, follow: false } };

export default async function AccountsPage() {
  const user = await currentUser();
  if (!user) return null;
  const db = await getDb();
  const accounts = await listAccounts(db, user.userId);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Trading accounts</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        Each account keeps its own currency and balance. Amounts in different currencies are never added together.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="list-title" className="lg:col-span-5">
          <h2 id="list-title" className="font-serif text-xl text-navy-950">Your accounts</h2>
          {accounts.length === 0 ? (
            <p className="mt-4 rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">No accounts yet. Add one with the form.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {accounts.map((a) => (
                <li key={a.id} className="rounded-md border border-ivory-300 bg-white p-4">
                  <Link href={`/dashboard/accounts/${a.id}`} className="font-medium text-navy-950 underline underline-offset-4">{a.name}</Link>
                  <p className="mt-1 text-sm text-slate-700">
                    {ACCOUNT_TYPE_LABELS[a.type as AccountType]} · {a.currency} · {a.status === "archived" ? "Archived" : "Active"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="create-title" className="rounded-lg border border-ivory-300 bg-white p-6 lg:col-span-7">
          <h2 id="create-title" className="font-serif text-xl text-navy-950">Add an account</h2>
          <div className="mt-5">
            <StateForm action={createAccountAction} label="Add an account" submitLabel="Add account" pendingLabel="Adding">
              <div>
                <label htmlFor="name" className={LABEL}>Account name</label>
                <input id="name" name="name" required maxLength={80} className={INPUT} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="type" className={LABEL}>Account type</label>
                  <select id="type" name="type" defaultValue="live" className={INPUT}>
                    {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((t) => (
                      <option key={t} value={t}>{ACCOUNT_TYPE_LABELS[t]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="currency" className={LABEL}>Account currency</label>
                  <input id="currency" name="currency" defaultValue="USD" required maxLength={3} pattern="[A-Za-z]{3}" className={INPUT} aria-describedby="currency-hint" />
                  <p id="currency-hint" className={HINT}>Three letters, such as USD or EUR.</p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="startingBalance" className={LABEL}>Starting balance</label>
                  <input id="startingBalance" name="startingBalance" inputMode="decimal" required className={INPUT} aria-describedby="balance-hint" />
                  <p id="balance-hint" className={HINT}>Up to four decimal places.</p>
                </div>
                <div>
                  <label htmlFor="openedOn" className={LABEL}>Opened on</label>
                  <input id="openedOn" name="openedOn" type="date" required className={INPUT} />
                </div>
              </div>
              <div>
                <label htmlFor="brokerName" className={LABEL}>Broker (optional)</label>
                <input id="brokerName" name="brokerName" maxLength={80} className={INPUT} />
                <p className={HINT}>Name only. No login details are requested or stored.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="defaultInstrument" className={LABEL}>Default instrument (optional)</label>
                  <input id="defaultInstrument" name="defaultInstrument" maxLength={20} className={INPUT} />
                </div>
                <div>
                  <label htmlFor="defaultRiskPercent" className={LABEL}>Default risk, % (optional)</label>
                  <input id="defaultRiskPercent" name="defaultRiskPercent" inputMode="decimal" className={INPUT} aria-describedby="risk-hint" />
                  <p id="risk-hint" className={HINT}>Leave empty if you have not decided. Unknown risk is not treated as zero.</p>
                </div>
              </div>
            </StateForm>
          </div>
        </section>
      </div>
    </Container>
  );
}
