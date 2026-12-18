/**
 * Whether new accounts can be created. Production stays closed until email verification and password recovery have been
 * confirmed to work on the live domain: set REGISTRATION_OPEN=1 only then. Development and tests are always open.
 */
export function registrationOpen(env: Record<string, string | undefined> = process.env): boolean {
  if (env.APP_ENV !== "production") return true;
  return env.REGISTRATION_OPEN === "1";
}

export const REGISTRATION_CLOSED_MESSAGE =
  "New accounts are not open yet. Existing members can sign in. We will open registration once email confirmation and password recovery are working reliably.";
