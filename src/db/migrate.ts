/**
  // Applies pending migrations. See the usage note on main() below.
 */
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import fs from "node:fs";
import path from "node:path";

neonConfig.webSocketConstructor = ws;

/**
 * Usage: npm run db:migrate -- --target=dev|test
 * Reads .env.local. Prints the host and database name (never the credentials) before changing anything.
 * "dev" uses DATABASE_URL; "test" uses TEST_DATABASE_URL. Production is not a target of this script.
 */
async function main() {
  const envFile = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

  const arg = process.argv.find((a) => a.startsWith("--target="))?.split("=")[1] ?? "dev";
  if (arg !== "dev" && arg !== "test") throw new Error("--target must be dev or test");
  const url = arg === "test" ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
  if (!url) throw new Error(`${arg === "test" ? "TEST_DATABASE_URL" : "DATABASE_URL"} is not set in .env.local`);
  if (process.env.APP_ENV === "production") throw new Error("This script does not migrate production.");

  const target = new URL(url);
  console.log(`Target: ${arg} | host ${target.hostname} | database ${target.pathname.slice(1)}`);
  const pool = new Pool({ connectionString: url });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "src/db/migrations") });
    console.log(`Migrations applied (or already current) on the ${arg} target.`);
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
