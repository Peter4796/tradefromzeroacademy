import { defineConfig } from "drizzle-kit";

// Migration generation does not connect to a database. Applying migrations uses src/db/migrate.ts.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  strict: true,
  verbose: true,
});
