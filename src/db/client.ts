import "server-only";
import fs from "node:fs";
import path from "node:path";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import ws from "ws";
import { parseEnv, EnvError } from "./env";
import * as schema from "./schema";
import type { AppDatabase } from "./types";

neonConfig.webSocketConstructor = ws;

/**
 * Application database.
 *
 * - With DATABASE_URL: Neon PostgreSQL over WebSocket, for production and for a development branch.
 * - Without DATABASE_URL, outside production: a file-backed PostgreSQL (PGlite) under .local/pglite. It persists
 *   across server restarts and is git-ignored. It is for local development only, and it is not Neon.
 * - Production without DATABASE_URL: refuses to start.
 *
 * The connection string never leaves the server. This module imports "server-only", so a client component that
 * imports it fails the build.
 */

const MIGRATIONS = path.join(process.cwd(), "src/db/migrations");

// The handle is shared through globalThis. Next bundles this module separately for server actions and for route
// handlers; each copy with its own cache would open a second PGlite instance on the same data folder, and two
// instances on one folder corrupt each other's writes. One process, one handle.
const globalForDb = globalThis as typeof globalThis & { __tfzDb?: Promise<AppDatabase> };

export function getDb(): Promise<AppDatabase> {
  globalForDb.__tfzDb ??= connect().catch((err: unknown) => {
    globalForDb.__tfzDb = undefined; // allow a retry after a transient failure
    throw err;
  });
  return globalForDb.__tfzDb;
}

/** Production: every migration file must have been recorded by the migrator, or the site refuses database work. */
async function assertSchemaCurrent(db: AppDatabase): Promise<void> {
  const journal = JSON.parse(fs.readFileSync(path.join(MIGRATIONS, "meta", "_journal.json"), "utf8")) as { entries: unknown[] };
  const rows = (await (db as unknown as { execute: (q: unknown) => Promise<{ rows: { n: number }[] }> }).execute(
    `select count(*)::int as n from drizzle.__drizzle_migrations`,
  )) as unknown as { rows: { n: number }[] };
  const applied = rows.rows?.[0]?.n ?? 0;
  if (applied < journal.entries.length) {
    throw new EnvError("The production database schema is not current. Apply the migrations through the guarded procedure first.");
  }
}

async function connect(): Promise<AppDatabase> {
  const env = parseEnv(process.env);

  // Test runs use only TEST_DATABASE_URL, so they can never write to the development database.
  const url = env.APP_ENV === "test" ? env.TEST_DATABASE_URL : env.DATABASE_URL;
  if (url) {
    const pool = new Pool({ connectionString: url });
    const db = drizzleNeon(pool, { schema });
    if (env.APP_ENV === "production") {
      // Production never migrates on connect. Migrations are applied only by the guarded, read-first production
      // procedure in docs/PRODUCTION_DEPLOYMENT.md. Here we only refuse to serve an out-of-date schema.
      await assertSchemaCurrent(db);
      return db as unknown as AppDatabase;
    }
    await migrateNeon(db, { migrationsFolder: MIGRATIONS });
    return db as unknown as AppDatabase;
  }

  if (env.APP_ENV === "production") {
    throw new EnvError("DATABASE_URL is required in production. See docs/P3_SETUP.md.");
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".local", "pglite");
  fs.mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as AppDatabase;
}
