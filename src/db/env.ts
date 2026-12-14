import { z } from "zod";

/**
 * Server-only environment validation. Values are read once and validated. Secrets are never imported
 * by client components.
 *
 * APP_ENV separates development, test and production. Test runs must never use a production database:
 * the test database is an in-process PostgreSQL (PGlite) unless TEST_DATABASE_URL is set to a non-production
 * database that is not the one in DATABASE_URL.
 */
const schema = z.object({
  APP_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .url()
    .refine((u) => /^postgres(ql)?:\/\//.test(u), "DATABASE_URL must be a PostgreSQL connection string")
    .optional(),
  TEST_DATABASE_URL: z
    .string()
    .url()
    .refine((u) => /^postgres(ql)?:\/\//.test(u), "TEST_DATABASE_URL must be a PostgreSQL connection string")
    .optional(),
});

export type AppEnv = z.infer<typeof schema>;

export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvError";
  }
}

export function parseEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join(".") || "env"}: ${i.message}`).join("; ");
    throw new EnvError(`Invalid environment: ${issues}`);
  }
  const env = result.data;
  if (env.APP_ENV === "test" && env.DATABASE_URL && env.TEST_DATABASE_URL === env.DATABASE_URL) {
    throw new EnvError("TEST_DATABASE_URL must not equal DATABASE_URL in test runs");
  }
  return env;
}
