import { describe, expect, it } from "vitest";
import { clientKey } from "./client-key";

describe("clientKey", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });

  it("ignores forwarded headers unless a trusted proxy is declared", () => {
    expect(clientKey(headers, {})).toBeNull();
    expect(clientKey(headers, { TRUST_PROXY: "0" })).toBeNull();
  });

  it("uses the first forwarded address, as a hash that never contains the address", () => {
    const key = clientKey(headers, { TRUST_PROXY: "1" });
    expect(key).toMatch(/^[0-9a-f]{24}$/);
    expect(key).not.toContain("203.0.113.9");
    expect(clientKey(new Headers({ "x-forwarded-for": "203.0.113.9" }), { TRUST_PROXY: "1" })).toBe(key);
  });

  it("returns null when the trusted proxy supplied no address", () => {
    expect(clientKey(new Headers(), { TRUST_PROXY: "1" })).toBeNull();
  });
});
