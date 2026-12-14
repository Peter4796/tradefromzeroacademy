import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/** Any Drizzle PostgreSQL database, whichever driver created it (Neon in production, PGlite in tests). */
export type AppDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;
