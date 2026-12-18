/**
 * Whether accounts and the journal can work on this deployment. Production is served before the production database
 * is connected to the site, so pages that need accounts show a plain notice instead of an error. Development and test
 * always have a database (a local file database when no URL is set).
 */
export function databaseConfigured(env: Record<string, string | undefined> = process.env): boolean {
  if (env.APP_ENV !== "production") return true;
  return (env.DATABASE_URL ?? "").trim() !== "";
}

export const ACCOUNTS_UNAVAILABLE_MESSAGE =
  "Accounts and the trading journal are not available on this site yet. The Academy, articles and tools are open to everyone.";
