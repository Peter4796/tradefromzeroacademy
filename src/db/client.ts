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

let cached: Promise<AppDatabase> | null = null;

export function getDb(): Promise<AppDatabase> {
  if (!cached) {
    cached = connect().catch((err: unknown) => {
      cached = null; // allow a retry after a transient failure
      throw err;
    });
  }
  return cached;
}

async function connect(): Promise<AppDatabase> {
  const env = parseEnv(process.env);

  if (env.DATABASE_URL) {
    const pool = new Pool({ connectionString: env.DATABASE_URL });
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
