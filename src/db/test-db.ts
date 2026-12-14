import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import path from "node:path";
import * as schema from "./schema";

/**
 * Creates an isolated, in-memory PostgreSQL database with every migration applied. Used only by tests.
 * PGlite is real PostgreSQL compiled to WebAssembly, so constraints and SQL behave as in PostgreSQL.
 * It never connects to DATABASE_URL.
 */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "src/db/migrations") });
  return { db, client, close: () => client.close() };
}
