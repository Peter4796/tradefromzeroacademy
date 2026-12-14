import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { getPreferences, listAccounts } from "@/lib/accounts/service";
import { deleteAccountAction } from "@/app/actions/auth";
import { updateSettingsAction } from "@/app/actions/workspace";
import { StateForm } from "@/components/auth/state-form";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import { BrowserTimezone } from "@/components/workspace/browser-timezone";
import { Container } from "@/components/layout/container";

export const metadata = { title: "Settings", robots: { index: false, follow: false } };

export default async function SettingsPage() {
  const user = await currentUser();
  if (!user) return null;
  const db = await getDb();
  const { prefs, displayName } = await getPreferences(db, user.userId);
  const accounts = await listAccounts(db, user.userId);
  const favourites = (prefs.favouriteInstruments ?? []).join(", ");

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Settings</h1>

      <section aria-labelledby="prefs-title" className="mt-8 max-w-2xl rounded-lg border border-ivory-300 bg-white p-6 sm:p-8">
        <h2 id="prefs-title" className="font-serif text-xl text-navy-950">Preferences</h2>
        <p className="mt-2 text-sm text-slate-700">
          Trade dates are stored in UTC. Your timezone is used only to group and display them. Changing it never changes a
          stored timestamp.
        </p>
        <div className="mt-6">
          <StateForm action={updateSettingsAction} label="Preferences" submitLabel="Save preferences" pendingLabel="Saving">
            <div>
              <label htmlFor="displayName" className={LABEL}>Display name (optional)</label>
              <input id="displayName" name="displayName" defaultValue={displayName ?? ""} maxLength={60} className={INPUT} />
            </div>
            <div>
              <label htmlFor="timezone" className={LABEL}>Timezone</label>
              <input id="timezone" name="timezone" defaultValue={prefs.timezone} required className={INPUT} aria-describedby="tz-hint" />
              <p id="tz-hint" className={HINT}>An IANA name, such as Europe/London or Africa/Nairobi.</p>
              <BrowserTimezone targetId="timezone" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="preferredCurrency" className={LABEL}>Preferred display currency</label>
                <input id="preferredCurrency" name="preferredCurrency" defaultValue={prefs.preferredCurrency} maxLength={3} pattern="[A-Za-z]{3}" className={INPUT} />
              </div>
              <div>
                <label htmlFor="preferredAccountId" className={LABEL}>Preferred account</label>
                <select id="preferredAccountId" name="preferredAccountId" defaultValue={prefs.preferredAccountId ?? ""} className={INPUT}>
                  <option value="">None</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="defaultInstrument" className={LABEL}>Default instrument</label>
                <input id="defaultInstrument" name="defaultInstrument" defaultValue={prefs.defaultInstrument ?? ""} maxLength={20} className={INPUT} />
              </div>
              <div>
                <label htmlFor="defaultRiskPercent" className={LABEL}>Default risk, %</label>
                <input id="defaultRiskPercent" name="defaultRiskPercent" defaultValue={prefs.defaultRiskPercent ?? ""} inputMode="decimal" className={INPUT} />
              </div>
            </div>
            <div>
              <label htmlFor="favouriteInstruments" className={LABEL}>Favourite instruments</label>
              <input id="favouriteInstruments" name="favouriteInstruments" defaultValue={favourites} className={INPUT} aria-describedby="fav-hint" />
              <p id="fav-hint" className={HINT}>Separate with commas.</p>
            </div>
          </StateForm>
        </div>
      </section>

      <section aria-labelledby="delete-title" className="mt-10 max-w-2xl rounded-lg border border-negative/30 bg-white p-6 sm:p-8">
        <h2 id="delete-title" className="font-serif text-xl text-navy-950">Delete your account</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          This permanently deletes your sign-in, sessions, profile, preferences, trading accounts, cash flows, and every
          record you have entered. It cannot be undone. Audit records of administrative actions keep their content but lose
          the link to your account. Copies held in provider backups are removed when those backups expire.
        </p>
        <div className="mt-6">
          <StateForm action={deleteAccountAction} label="Delete account" submitLabel="Delete my account" pendingLabel="Deleting">
            <div>
              <label htmlFor="confirm" className={LABEL}>Type DELETE to confirm</label>
              <input id="confirm" name="confirm" required autoComplete="off" className={INPUT} />
            </div>
            <div>
              <label htmlFor="deletePassword" className={LABEL}>Your password</label>
              <input id="deletePassword" name="password" type="password" autoComplete="current-password" required className={INPUT} />
            </div>
          </StateForm>
        </div>
      </section>
    </Container>
  );
}
