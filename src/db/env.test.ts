import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("connection string validation", () => {
  it("treats empty DATABASE_URL and TEST_DATABASE_URL as unset", () => {
    const env = parseEnv({ APP_ENV: "test", DATABASE_URL: "", TEST_DATABASE_URL: "   " });
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.TEST_DATABASE_URL).toBeUndefined();
  });

  it("still rejects a value that is not a PostgreSQL URL", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://example" })).toThrow();
  });

  it("refuses a test run whose test database is the development database", () => {
    const url = "postgresql://user:pw@example.neon.tech/neondb";
    expect(() => parseEnv({ APP_ENV: "test", DATABASE_URL: url, TEST_DATABASE_URL: url })).toThrow();
  });
});
