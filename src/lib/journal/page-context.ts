/**
 * Loads what the journal pages need: accounts, preferences, the resolved timezone, strategies and suggestions.
 * Every query is scoped to the signed-in user. Nothing here takes an owner from the request.
 */
import Decimal from "decimal.js";
import type { AppDatabase } from "@/db/types";
import { getPreferences, listAccounts } from "@/lib/accounts/service";
import { listStrategies } from "./strategies-service";
import { recentInstruments } from "./trades-service";
import { resolveTimezone } from "./timezone";
import { zonedLocalToUtc } from "./time";

export interface JournalContext {
  accounts: { id: string; name: string; currency: string; archived: boolean; startingBalance: string; openedOn: string }[];
  activeAccounts: { id: string; name: string; currency: string }[];
  preferredAccountId: string | null;
  timezone: string;
  strategies: { id: string; name: string }[];
  suggestions: string[];
  favourites: string[];
}

export async function journalContext(db: AppDatabase, userId: string, cookieZone: string | undefined): Promise<JournalContext> {
  const prefs = (await getPreferences(db, userId)).prefs;
  const accounts = (await listAccounts(db, userId)).map((a) => ({
    id: a.id,
    name: a.name,
    currency: a.currency,
    archived: a.status === "archived",
    startingBalance: a.startingBalance,
    openedOn: a.openedOn,
  }));
  const strategies = (await listStrategies(db, userId)).filter((x) => !x.archived).map((x) => ({ id: x.id, name: x.name }));
  const recent = await recentInstruments(db, userId, 8);
  const favourites = prefs.favouriteInstruments ?? [];
  const suggestions = [...new Set([...favourites, ...recent])];
  return {
    accounts,
    activeAccounts: accounts.filter((a) => !a.archived).map(({ id, name, currency }) => ({ id, name, currency })),
    preferredAccountId: prefs.preferredAccountId ?? null,
    timezone: resolveTimezone({ timezone: prefs.timezone, timezoneManual: prefs.timezoneManual }, cookieZone),
    strategies,
    suggestions,
    favourites,
  };
}

/** UTC bounds for an inclusive range of calendar days in a timezone. The upper bound is exclusive. */
export function dayRangeUtc(from: string | undefined, to: string | undefined, timeZone: string): { from?: Date; to?: Date } {
  const out: { from?: Date; to?: Date } = {};
  const isDay = (v: string | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
  if (isDay(from)) {
    const r = zonedLocalToUtc(`${from}T00:00`, timeZone);
    if ("utc" in r) out.from = r.utc;
  }
  if (isDay(to)) {
    const d = new Date(`${to}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    const r = zonedLocalToUtc(`${d.toISOString().slice(0, 10)}T00:00`, timeZone);
    if ("utc" in r) out.to = r.utc;
  }
  return out;
}

/** Converts a stored decimal string to a display form without trailing zeros. */
export function displayMoney(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "Not recorded";
  try {
    return new Decimal(value).toString();
  } catch {
    return value;
  }
}
