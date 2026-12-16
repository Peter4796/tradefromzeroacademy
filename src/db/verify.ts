/**
 * Read-only schema verification. Usage: npm run db:verify -- --target=dev|test
 *
 * Builds a fingerprint of the public schema (tables, columns and types, nullability, defaults, constraints and
 * indexes), then compares it with a fingerprint of a freshly migrated in-memory PostgreSQL database built from the
 * same migration files. Also checks that the migration journal matches the migration files. Only SELECT
 * statements run against the target. Host and database name are printed; credentials are never printed.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { createTestDb } from "./test-db";

neonConfig.webSocketConstructor = ws;

const FINGERPRINT_SQL = `
select 'table' as kind, table_name as name, '' as detail
  from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'
union all
select 'column', table_name || '.' || column_name,
       data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '') || ' ' || coalesce(character_maximum_length::text, '') || ' ' || coalesce(numeric_precision::text, '') || ',' || coalesce(numeric_scale::text, '')
  from information_schema.columns where table_schema = 'public'
union all
select 'constraint', c.conrelid::regclass::text || ':' || c.conname, c.contype::text || ' ' || pg_get_constraintdef(c.oid)
  from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'public'
union all
select 'index', indexname, indexdef from pg_indexes where schemaname = 'public'
`;

type Row = { kind: string; name: string; detail: string };

function fingerprint(rows: Row[]): { hash: string; counts: Record<string, number> } {
  const sorted = rows.map((r) => `${r.kind}|${r.name}|${r.detail}`).sort();
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  return { hash: createHash("sha256").update(sorted.join("\n")).digest("hex").slice(0, 16), counts };
}

function journalEntries(): number {
  const journal = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/db/migrations/meta/_journal.json"), "utf8"));
  return journal.entries.length;
}

async function main() {
  const envFile = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
  const arg = process.argv.find((a) => a.startsWith("--target="))?.split("=")[1] ?? "dev";
  if (arg !== "dev" && arg !== "test") throw new Error("--target must be dev or test");
  const url = arg === "test" ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
  if (!url) throw new Error("connection string not set in .env.local");

  // Reference: a fresh in-memory database built from the migration files.
  const reference = await createTestDb();
  const ref = await reference.client.query<Row>(FINGERPRINT_SQL);
  const refPrint = fingerprint(ref.rows);
  await reference.close();

  const target = new URL(url);
  console.log(`Target: ${arg} | host ${target.hostname} | database ${target.pathname.slice(1)}`);
  const pool = new Pool({ connectionString: url });
  try {
    const live = await pool.query<Row>(FINGERPRINT_SQL);
    const livePrint = fingerprint(live.rows);
    const journal = await pool.query<{ count: string }>(
      `select count(*)::text as count from drizzle.__drizzle_migrations`,
    );
    const applied = Number(journal.rows[0].count);
    console.log(`Reference fingerprint: ${refPrint.hash}  ${JSON.stringify(refPrint.counts)}`);
    console.log(`Target fingerprint:    ${livePrint.hash}  ${JSON.stringify(livePrint.counts)}`);
    console.log(`Schema matches reference: ${refPrint.hash === livePrint.hash}`);
    console.log(`Migrations recorded: ${applied} | migration files: ${journalEntries()} | journal matches: ${applied === journalEntries()}`);
    if (refPrint.hash !== livePrint.hash || applied !== journalEntries()) process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
