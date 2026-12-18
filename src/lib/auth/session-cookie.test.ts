import { describe, expect, it } from "vitest";
import { decideCookieSecure } from "./cookie-policy";

const PROD = "https://tradefromzeroacademy.com";

describe("session cookie Secure flag (decided from the request)", () => {
  it("is Secure on a production host without any proxy header", () => {
    expect(decideCookieSecure({ forwardedProto: null, host: "tradefromzeroacademy.com", siteUrl: PROD, trustProxy: false })).toBe(true);
  });

  it("is not Secure on localhost, so WebKit keeps the cookie during local development", () => {
    expect(decideCookieSecure({ forwardedProto: null, host: "localhost:3100", siteUrl: PROD, trustProxy: false })).toBe(false);
    expect(decideCookieSecure({ forwardedProto: null, host: "127.0.0.1:3300", siteUrl: PROD, trustProxy: false })).toBe(false);
  });

  it("ignores a client-supplied x-forwarded-proto unless TRUST_PROXY=1", () => {
    // A spoofed "http" on a production host must not weaken the cookie.
    expect(decideCookieSecure({ forwardedProto: "http", host: "tradefromzeroacademy.com", siteUrl: PROD, trustProxy: false })).toBe(true);
    // A spoofed "https" on localhost must not be trusted either.
    expect(decideCookieSecure({ forwardedProto: "https", host: "localhost:3100", siteUrl: PROD, trustProxy: false })).toBe(false);
  });

  it("follows the trusted proxy's protocol when TRUST_PROXY=1", () => {
    expect(decideCookieSecure({ forwardedProto: "https", host: "localhost:3100", siteUrl: PROD, trustProxy: true })).toBe(true);
    expect(decideCookieSecure({ forwardedProto: "http", host: "tradefromzeroacademy.com", siteUrl: PROD, trustProxy: true })).toBe(false);
  });

  it("uses the first value of a comma-separated forwarded header", () => {
    expect(decideCookieSecure({ forwardedProto: "https, http", host: "app.example", siteUrl: PROD, trustProxy: true })).toBe(true);
  });

  it("treats an unexpected forwarded value as absent", () => {
    expect(decideCookieSecure({ forwardedProto: "ws", host: "tradefromzeroacademy.com", siteUrl: PROD, trustProxy: true })).toBe(true);
  });
});
