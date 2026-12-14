import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site-config";

describe("resolveSiteUrl", () => {
  it("defaults to the production domain when unset", () => {
    expect(resolveSiteUrl(undefined)).toBe("https://tradefromzeroacademy.com");
    expect(resolveSiteUrl("")).toBe("https://tradefromzeroacademy.com");
  });
  it("accepts a local development origin", () => {
    expect(resolveSiteUrl("http://localhost:3000")).toBe("http://localhost:3000");
    expect(resolveSiteUrl("http://localhost:3000/")).toBe("http://localhost:3000");
  });
  it("rejects paths, queries, fragments, other protocols and malformed values", () => {
    const fallback = "https://tradefromzeroacademy.com";
    expect(resolveSiteUrl("https://example.com/path")).toBe(fallback);
    expect(resolveSiteUrl("https://example.com/?x=1")).toBe(fallback);
    expect(resolveSiteUrl("https://example.com/#top")).toBe(fallback);
    expect(resolveSiteUrl("ftp://example.com")).toBe(fallback);
    expect(resolveSiteUrl("not a url")).toBe(fallback);
  });
});
