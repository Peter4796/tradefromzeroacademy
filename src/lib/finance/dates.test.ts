import { describe, expect, it } from "vitest";
import { isCalendarDate, isValidTimeZone, localDateKey, parseInstant } from "./dates";

describe("parseInstant", () => {
  it("accepts timezone-qualified instants and rejects date-only or local values", () => {
    expect(parseInstant("2026-12-01T10:00:00Z")).not.toBeNull();
    expect(parseInstant("2026-12-01T23:30:00-05:00")).not.toBeNull();
    expect(parseInstant("2026-12-01")).toBeNull();
    expect(parseInstant("2026-12-01T10:00:00")).toBeNull(); // no offset: ambiguous, rejected
    expect(parseInstant("2026-13-01T10:00:00Z")).toBeNull(); // month 13
    expect(parseInstant("not a date")).toBeNull();
    expect(parseInstant(null)).toBeNull();
  });
});

describe("localDateKey (timezone boundaries, hand-derived)", () => {
  // 2026-12-02T03:00Z is 2026-12-02 in UTC, but 2026-12-01 22:00 in New York (UTC-5 in December).
  it("assigns the calendar day in the chosen timezone, not in UTC", () => {
    expect(localDateKey("2026-12-02T03:00:00Z", "UTC")).toBe("2026-12-02");
    expect(localDateKey("2026-12-02T03:00:00Z", "America/New_York")).toBe("2026-12-01");
  });
  // 2026-12-01T23:30Z is 2026-12-02 08:30 in Tokyo (UTC+9).
  it("moves late-evening UTC trades into the next day for eastern timezones", () => {
    expect(localDateKey("2026-12-01T23:30:00Z", "Asia/Tokyo")).toBe("2026-12-02");
    expect(localDateKey("2026-12-01T23:30:00Z", "UTC")).toBe("2026-12-01");
  });
  it("returns null for an unknown timezone rather than falling back silently", () => {
    expect(localDateKey("2026-12-01T10:00:00Z", "Mars/Olympus")).toBeNull();
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidTimeZone("Europe/London")).toBe(true);
  });
  it("returns null for an invalid instant", () => {
    expect(localDateKey("2026-12-01", "UTC")).toBeNull();
  });
});

describe("isCalendarDate", () => {
  it("accepts real dates and rejects impossible ones", () => {
    expect(isCalendarDate("2026-12-14")).toBe(true);
    expect(isCalendarDate("2028-02-29")).toBe(true); // leap year
    expect(isCalendarDate("2026-02-29")).toBe(false); // not a leap year
    expect(isCalendarDate("2026-02-30")).toBe(false);
    expect(isCalendarDate("2026-1-5")).toBe(false);
    expect(isCalendarDate("14/12/2026")).toBe(false);
  });
});
