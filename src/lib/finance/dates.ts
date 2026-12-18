/**
 * Date and timezone helpers for grouping trades by calendar day.
 * Pure functions. Invalid input returns null; it never silently becomes today or UTC midnight.
 */

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** Parses a timezone-qualified ISO 8601 instant. Returns null for date-only, local or malformed values. */
export function parseInstant(value: string | null | undefined): Date | null {
  if (typeof value !== "string" || !ISO_INSTANT.test(value)) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const dayFormatters = new Map<string, Intl.DateTimeFormat | null>();

/** One formatter per timezone, reused. Building a formatter per trade was the main cost of the calendar. */
function dayFormatter(timeZone: string): Intl.DateTimeFormat | null {
  let f = dayFormatters.get(timeZone);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    } catch {
      f = null;
    }
    dayFormatters.set(timeZone, f);
  }
  return f;
}

/** True if the runtime recognises the IANA timezone name. */
export function isValidTimeZone(timeZone: string): boolean {
  return dayFormatter(timeZone) !== null;
}

/** Calendar date (YYYY-MM-DD) of an instant as seen in the given IANA timezone. Null if either input is invalid. */
export function localDateOfInstant(instant: Date, timeZone: string): string | null {
  if (Number.isNaN(instant.getTime())) return null;
  const f = dayFormatter(timeZone);
  return f ? f.format(instant) : null;
}

/** Calendar date (YYYY-MM-DD) of an ISO instant string in the given timezone. Null if either input is invalid. */
export function localDateKey(value: string | null | undefined, timeZone: string): string | null {
  const d = parseInstant(value);
  return d ? localDateOfInstant(d, timeZone) : null;
}

/** Whether a value is a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
