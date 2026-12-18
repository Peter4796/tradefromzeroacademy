import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { createStrategyAction, setStrategyArchivedAction, updateStrategyRulesAction } from "@/app/actions/journal";
import { listStrategies } from "@/lib/journal/strategies-service";

export const metadata = { title: "Strategies", robots: { index: false, follow: false } };

export default async function StrategiesPage() {
  const user = await currentUser();
  if (!user) return null;
  const strategies = await listStrategies(await getDb(), user.userId);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Strategies</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        Write down the rules you trade by. When you change them, the new rules become a new version. Earlier trades keep the version they were recorded under, so old results are never re-labelled.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="list-title" className="space-y-6 lg:col-span-8">
          <h2 id="list-title" className="font-serif text-xl text-navy-950">Your strategies</h2>
          {strategies.length === 0 ? (
            <p className="rounded-md border border-dashed border-ivory-300 bg-white p-4 text-sm text-slate-700">No strategies yet. Add one with the form, or leave the field blank on a trade.</p>
          ) : null}
          {strategies.map((s) => (
            <article key={s.id} className="rounded-lg border border-ivory-300 bg-white p-5" aria-labelledby={`s-${s.id}`}>
              <h3 id={`s-${s.id}`} className="font-serif text-lg text-navy-950">
                {s.name} {s.archived ? <span className="text-sm font-normal text-slate-600">(archived)</span> : null}
              </h3>
              <p className="mt-1 text-sm text-slate-700">Version {s.versionNumber} · {s.tradeCount} {s.tradeCount === 1 ? "trade" : "trades"}</p>
              <div className="mt-4">
                <StateForm action={updateStrategyRulesAction} label={`Rules for ${s.name}`} submitLabel="Save rules as new version" pendingLabel="Saving">
                  <input type="hidden" name="strategyId" value={s.id} />
                  <div>
                    <label htmlFor={`rules-${s.id}`} className={LABEL}>Rules</label>
                    <textarea id={`rules-${s.id}`} name="description" rows={4} maxLength={2000} defaultValue={s.description ?? ""} className={INPUT} aria-describedby={`rules-hint-${s.id}`} />
                    <p id={`rules-hint-${s.id}`} className={HINT}>Saving changed text creates a new version. Unchanged text creates nothing.</p>
                  </div>
                </StateForm>
              </div>
              <div className="mt-4">
                <StateForm action={setStrategyArchivedAction} label={`Archive state for ${s.name}`} submitLabel={s.archived ? "Restore strategy" : "Archive strategy"} pendingLabel="Saving">
                  <input type="hidden" name="strategyId" value={s.id} />
                  <input type="hidden" name="archived" value={s.archived ? "no" : "yes"} />
                  <p className="text-sm text-slate-700">{s.archived ? "Restore to use it on new trades." : "Archived strategies stay on existing trades but cannot be chosen for new ones."}</p>
                </StateForm>
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="new-title" className="rounded-lg border border-ivory-300 bg-white p-6 lg:col-span-4 lg:self-start">
          <h2 id="new-title" className="font-serif text-xl text-navy-950">Add a strategy</h2>
          <div className="mt-5">
            <StateForm action={createStrategyAction} label="Add a strategy" submitLabel="Add strategy" pendingLabel="Adding">
              <div>
                <label htmlFor="new-name" className={LABEL}>Name</label>
                <input id="new-name" name="name" required maxLength={60} className={INPUT} />
              </div>
              <div>
                <label htmlFor="new-desc" className={LABEL}>Rules (optional)</label>
                <textarea id="new-desc" name="description" rows={4} maxLength={2000} className={INPUT} />
              </div>
            </StateForm>
          </div>
        </section>
      </div>
    </Container>
  );
}
