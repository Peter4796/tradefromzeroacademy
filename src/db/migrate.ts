/**
 * Applies pending migrations to the database named in DATABASE_URL. Run with: npm run db:migrate.
 * The target is whichever database DATABASE_URL names. Confirm that value before running against shared data.
 */
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import path from "node:path";
import { parseEnv } from "./env";

neonConfig.webSocketConstructor = ws;

async function main() {
  const env = parseEnv(process.env);
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See docs/P3_SETUP.md.");
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "src/db/migrations") });
    console.log(`Migrations applied to ${env.APP_ENV} database.`);
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
