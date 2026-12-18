import { isValidTimeZone } from "@/lib/finance/dates";

/** Cookie holding the browser's timezone. It is used only when the user has not chosen a timezone in Settings. */
export const TZ_COOKIE = "tfz_tz";

/**
 * The timezone that journal pages use. A manual choice from Settings always wins. Otherwise the browser's zone
 * (from the cookie) is used, and the saved value is the fallback. Invalid zone names are ignored.
 */
export function resolveTimezone(prefs: { timezone: string; timezoneManual: boolean }, cookieValue: string | undefined): string {
  if (prefs.timezoneManual) return prefs.timezone;
  if (cookieValue && isValidTimeZone(cookieValue)) return cookieValue;
  return prefs.timezone;
}
