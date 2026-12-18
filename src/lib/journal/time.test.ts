import { describe, expect, it } from "vitest";
import { offsetMinutes, utcToZonedLocal, zonedLocalToUtc } from "./time";

/*
 * Hand-derived reference values (2026 transitions):
 * - Europe/London springs forward on Sunday 29 March 2026 at 01:00 GMT, so 01:00 to 01:59 does not exist.
 * - Europe/London falls back on Sunday 25 October 2026 at 02:00 BST, so 01:00 to 01:59 happens twice.
 * - America/New_York in December is UTC-5. Asia/Tokyo is UTC+9 all year.
 */
describe("zoned local time to UTC (hand-derived)", () => {
  it("converts a winter London time at GMT (offset 0) unchanged", () => {
    const r = zonedLocalToUtc("2026-12-18T12:00", "Europe/London");
    expect("utc" in r && r.utc.toISOString()).toBe("2026-12-18T12:00:00.000Z");
  });

  it("converts New York in December with offset -5", () => {
    const r = zonedLocalToUtc("2026-12-18T12:00", "America/New_York");
    expect("utc" in r && r.utc.toISOString()).toBe("2026-12-18T17:00:00.000Z");
  });

  it("converts Tokyo with offset +9, crossing back to the previous UTC day", () => {
    const r = zonedLocalToUtc("2026-12-18T09:00", "Asia/Tokyo");
    expect("utc" in r && r.utc.toISOString()).toBe("2026-12-18T00:00:00.000Z");
  });

  it("refuses a time inside the spring-forward gap in London", () => {
    expect(zonedLocalToUtc("2026-03-29T01:30", "Europe/London")).toEqual({ error: "nonexistent" });
  });

  it("returns the earlier instant, flagged ambiguous, for a time inside the autumn overlap in London", () => {
    // 01:30 BST (UTC+1) is 00:30Z; the same wall time again at GMT would be 01:30Z. The earlier one is used.
    const r = zonedLocalToUtc("2026-10-25T01:30", "Europe/London");
    expect("utc" in r && r.utc.toISOString()).toBe("2026-10-25T00:30:00.000Z");
    expect("utc" in r && r.ambiguous).toBe(true);
  });

  it("is not ambiguous outside a transition", () => {
    const r = zonedLocalToUtc("2026-07-01T10:00", "Europe/London");
    expect("utc" in r && r.ambiguous).toBe(false);
    expect("utc" in r && r.utc.toISOString()).toBe("2026-07-01T09:00:00.000Z");
  });

  it("rejects an impossible calendar date and an unknown zone", () => {
    expect(zonedLocalToUtc("2026-02-30T10:00", "UTC")).toEqual({ error: "invalid" });
    expect(zonedLocalToUtc("2026-12-18T10:00", "Not/AZone")).toEqual({ error: "invalid" });
    expect(zonedLocalToUtc("18/12/2026 10:00", "UTC")).toEqual({ error: "invalid" });
  });

  it("reports the zone offset in minutes", () => {
    expect(offsetMinutes(Date.UTC(2026, 6, 1), "Europe/London")).toBe(60);
    expect(offsetMinutes(Date.UTC(2026, 11, 18), "America/New_York")).toBe(-300);
  });

  it("round-trips a UTC instant to the local wall time for a form", () => {
    expect(utcToZonedLocal(new Date("2026-12-18T17:00:00Z"), "America/New_York")).toBe("2026-12-18T12:00");
  });
});
