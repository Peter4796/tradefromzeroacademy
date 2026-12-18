import { describe, expect, it } from "vitest";
import { registrationOpen } from "./registration-policy";

describe("registration gate", () => {
  it("is open in development and test", () => {
    expect(registrationOpen({ APP_ENV: "development" })).toBe(true);
    expect(registrationOpen({ APP_ENV: "test" })).toBe(true);
  });
  it("is closed in production unless explicitly opened", () => {
    expect(registrationOpen({ APP_ENV: "production" })).toBe(false);
    expect(registrationOpen({ APP_ENV: "production", REGISTRATION_OPEN: "0" })).toBe(false);
    expect(registrationOpen({ APP_ENV: "production", REGISTRATION_OPEN: "1" })).toBe(true);
  });
});
