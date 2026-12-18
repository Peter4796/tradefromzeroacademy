import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { saveReflectionAction } from "@/app/actions/journal";
import { getDailyReflection, getWeeklyReview, getMonthlyReview, mondayOf, recentReflections } from "@/lib/journal/reflections-service";
import { journalContext } from "@/lib/journal/page-context";
import { isCalendarDate } from "@/lib/finance/dates";
import { TZ_COOKIE } from "@/lib/journal/timezone";
import { cookies } from "next/headers";

export const metadata = { title: "Reviews", robots: { index: false, follow: false } };

function pick(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** Today's calendar date in a zone, as YYYY-MM-DD. */
function todayIn(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await currentUser();
  if (!user) return null;
  const sp = await searchParams;
  const db = await getDb();
  const ctx = await journalContext(db, user.userId, (await cookies()).get(TZ_COOKIE)?.value);
  const today = todayIn(ctx.timezone);
  const dayParam = pick(sp, "day");
  const day = isCalendarDate(dayParam) ? dayParam : today;
  const week = mondayOf(pick(sp, "week") && isCalendarDate(pick(sp, "week")) ? pick(sp, "week") : today);
  const monthParam = pick(sp, "month");
  const month = /^\d{4}-\d{2}$/.test(monthParam) ? `${monthParam}-01` : `${today.slice(0, 7)}-01`;

  const [dailyText, weeklyText, monthlyText, recent] = await Promise.all([
    getDailyReflection(db, user.userId, day),
    getWeeklyReview(db, user.userId, week),
    getMonthlyReview(db, user.userId, month),
    recentReflections(db, user.userId, 6),
  ]);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Reviews</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700">
        Optional notes for the day, the week and the month. Write what you noticed, not what you should have done. Blank text clears a note.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <section aria-labelledby="daily-title" className="rounded-lg border border-ivory-300 bg-white p-6">
          <h2 id="daily-title" className="font-serif text-xl text-navy-950">Daily reflection</h2>
          <form method="get" className="mt-4">
            <label htmlFor="day" className={LABEL}>Day</label>
            <div className="mt-1 flex gap-2">
              <input id="day" name="day" type="date" defaultValue={day} className={INPUT} />
              <button type="submit" className="min-h-11 inline-flex items-center rounded-md border border-ivory-300 px-3 text-sm font-medium text-navy-950">Open</button>
            </div>
          </form>
          <div className="mt-5">
            <StateForm action={saveReflectionAction} label="Daily reflection" submitLabel="Save reflection" pendingLabel="Saving">
              <input type="hidden" name="kind" value="daily" />
              <input type="hidden" name="key" value={day} />
              <div>
                <label htmlFor="daily-body" className={LABEL}>What went well, what did not, what you will watch next time</label>
                <textarea id="daily-body" name="body" rows={6} maxLength={4000} defaultValue={dailyText ?? ""} className={INPUT} aria-describedby="daily-hint" />
                <p id="daily-hint" className={HINT}>Up to 4,000 characters. Saved only when you press the button.</p>
              </div>
            </StateForm>
          </div>
        </section>

        <section aria-labelledby="weekly-title" className="rounded-lg border border-ivory-300 bg-white p-6">
          <h2 id="weekly-title" className="font-serif text-xl text-navy-950">Weekly review</h2>
          <p className="mt-2 text-sm text-slate-700">Week beginning Monday {week}.</p>
          <div className="mt-5">
            <StateForm action={saveReflectionAction} label="Weekly review" submitLabel="Save weekly review" pendingLabel="Saving">
              <input type="hidden" name="kind" value="weekly" />
              <input type="hidden" name="key" value={week} />
              <div>
                <label htmlFor="weekly-body" className={LABEL}>Week in review</label>
                <textarea id="weekly-body" name="body" rows={6} maxLength={4000} defaultValue={weeklyText ?? ""} className={INPUT} />
              </div>
            </StateForm>
          </div>
        </section>

        <section aria-labelledby="monthly-title" className="rounded-lg border border-ivory-300 bg-white p-6">
          <h2 id="monthly-title" className="font-serif text-xl text-navy-950">Monthly review</h2>
          <p className="mt-2 text-sm text-slate-700">Month starting {month}.</p>
          <div className="mt-5">
            <StateForm action={saveReflectionAction} label="Monthly review" submitLabel="Save monthly review" pendingLabel="Saving">
              <input type="hidden" name="kind" value="monthly" />
              <input type="hidden" name="key" value={month} />
              <div>
                <label htmlFor="monthly-body" className={LABEL}>Month in review</label>
                <textarea id="monthly-body" name="body" rows={6} maxLength={4000} defaultValue={monthlyText ?? ""} className={INPUT} />
              </div>
            </StateForm>
          </div>
        </section>
      </div>

      <section aria-labelledby="recent-title" className="mt-10">
        <h2 id="recent-title" className="font-serif text-xl text-navy-950">Recent notes</h2>
        {recent.daily.length + recent.weekly.length === 0 ? (
          <p className="mt-3 text-sm text-slate-700">No notes yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {recent.daily.map((r) => (
              <li key={`d-${r.day}`} className="rounded-md border border-ivory-300 bg-white p-4 text-sm"><span className="font-medium text-navy-950">Day {r.day}:</span> <span className="text-slate-700">{r.body.slice(0, 160)}{r.body.length > 160 ? "…" : ""}</span></li>
            ))}
            {recent.weekly.map((r) => (
              <li key={`w-${r.day}`} className="rounded-md border border-ivory-300 bg-white p-4 text-sm"><span className="font-medium text-navy-950">Week from {r.day}:</span> <span className="text-slate-700">{r.body.slice(0, 160)}{r.body.length > 160 ? "…" : ""}</span></li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
