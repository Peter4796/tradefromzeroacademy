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

async function connect(): Promise<AppDatabase> {
  const env = parseEnv(process.env);

  // Test runs use only TEST_DATABASE_URL, so they can never write to the development database.
  const url = env.APP_ENV === "test" ? env.TEST_DATABASE_URL : env.DATABASE_URL;
  if (url) {
    const pool = new Pool({ connectionString: url });
    const db = drizzleNeon(pool, { schema });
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
