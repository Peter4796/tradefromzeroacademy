/**
 * Local wall-clock time to UTC, for the journal's timestamps. Pure: uses only Intl, no framework.
 *
 * Rules (documented in docs/P4_JOURNAL_DESIGN.md):
 * - A local time that does not exist (spring-forward gap) returns null. The caller must ask again.
 * - A local time that occurs twice (fall-back overlap) returns the EARLIER instant, with ambiguous: true.
 */
import { isValidTimeZone } from "@/lib/finance/dates";

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Offset of a zone from UTC, in minutes, at a given instant. */
export function offsetMinutes(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}

export type LocalToUtc = { utc: Date; ambiguous: boolean } | { error: "invalid" | "nonexistent" };

/** Converts "YYYY-MM-DDTHH:mm[:ss]" in an IANA zone to a UTC instant. */
export function zonedLocalToUtc(local: string, timeZone: string): LocalToUtc {
  const m = LOCAL.exec(local.trim());
  if (!m || !isValidTimeZone(timeZone)) return { error: "invalid" };
  const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4], m[5], m[6] ?? "0"].map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return { error: "invalid" };
  const wall = Date.UTC(y, mo - 1, d, h, mi, s);
  const check = new Date(wall);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return { error: "invalid" };

  // Every offset the zone uses near this wall time (one day either side covers any real transition).
  const offsets = new Set([offsetMinutes(wall - 86_400_000, timeZone), offsetMinutes(wall, timeZone), offsetMinutes(wall + 86_400_000, timeZone)]);
  const valid: number[] = [];
  for (const off of offsets) {
    const candidate = wall - off * 60_000;
    if (offsetMinutes(candidate, timeZone) === off) valid.push(candidate);
  }
  if (valid.length === 0) return { error: "nonexistent" };
  valid.sort((a, b) => a - b);
  return { utc: new Date(valid[0]), ambiguous: valid.length > 1 };
}

/** UTC instant to "YYYY-MM-DDTHH:mm" in a zone, for pre-filling a form. */
export function utcToZonedLocal(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instant);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
