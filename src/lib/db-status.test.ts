import { describe, expect, it } from "vitest";
import { databaseConfigured } from "./db-status";

describe("database availability for accounts", () => {
  it("is always available outside production", () => {
    expect(databaseConfigured({ APP_ENV: "development" })).toBe(true);
    expect(databaseConfigured({ APP_ENV: "test" })).toBe(true);
  });
  it("is unavailable in production without a database URL, and available with one", () => {
    expect(databaseConfigured({ APP_ENV: "production" })).toBe(false);
    expect(databaseConfigured({ APP_ENV: "production", DATABASE_URL: "   " })).toBe(false);
    expect(databaseConfigured({ APP_ENV: "production", DATABASE_URL: "postgresql://host/db" })).toBe(true);
  });
});
