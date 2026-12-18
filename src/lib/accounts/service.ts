import { and, asc, desc, eq } from "drizzle-orm";
import Decimal from "decimal.js";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { isCalendarDate, isValidTimeZone } from "@/lib/finance/dates";

/**
 * Trading accounts, cash flows and preferences. Every function takes the authenticated user's id from the caller's
 * server session. None accepts an owner id from client input.
 *
 * Ownership: an account that belongs to another user is reported exactly as a missing account (not_found), so the
 * response does not reveal which ids exist.
 *
 * Money: amounts are validated as decimal strings and written as NUMERIC. Arithmetic uses decimal.js.
 */

export const ACCOUNT_TYPES = ["live", "demo", "prop_firm", "backtest"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  live: "Live",
  demo: "Demonstration (not a real account)",
  prop_firm: "Prop firm",
  backtest: "Backtest",
};

export type Problem = { ok: false; reason: "invalid_input" | "not_found" | "duplicate_name"; field?: string; message: string };

const MONEY = /^\d{1,15}(\.\d{1,4})?$/;
const RISK = /^\d{1,3}(\.\d{1,3})?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export function parseMoneyInput(raw: string): Decimal | null {
  const t = raw.trim();
  if (!MONEY.test(t)) return null;
  return new Decimal(t);
}

export type AccountInput = {
  name: string;
  type: AccountType;
  currency: string;
  startingBalance: string;
  brokerName?: string | null;
  openedOn: string;
  defaultInstrument?: string | null;
  defaultRiskPercent?: string | null;
};

export function validateAccountInput(input: AccountInput): Problem | { ok: true; value: AccountInput } {
  const name = input.name.trim();
  if (name.length < 1 || name.length > 80) return { ok: false, reason: "invalid_input", field: "name", message: "Name must be 1 to 80 characters." };
  if (!ACCOUNT_TYPES.includes(input.type)) return { ok: false, reason: "invalid_input", field: "type", message: "Choose a valid account type." };
  const currency = input.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, reason: "invalid_input", field: "currency", message: "Currency must be a three-letter code, such as USD." };
  const balance = parseMoneyInput(input.startingBalance);
  if (!balance || balance.isNegative()) return { ok: false, reason: "invalid_input", field: "startingBalance", message: "Starting balance must be zero or a positive amount with up to four decimal places." };
  if (!isCalendarDate(input.openedOn)) {
    return { ok: false, reason: "invalid_input", field: "openedOn", message: "Opening date must be a real date in YYYY-MM-DD form." };
  }
  const broker = input.brokerName?.trim() || null;
  if (broker && broker.length > 80) return { ok: false, reason: "invalid_input", field: "brokerName", message: "Broker name must be 80 characters or fewer." };
  const instrument = input.defaultInstrument?.trim().toUpperCase() || null;
  if (instrument && !/^[A-Z0-9._\/-]{1,20}$/.test(instrument)) return { ok: false, reason: "invalid_input", field: "defaultInstrument", message: "Instrument symbols use letters, digits and . _ / - (up to 20)." };
  let risk: string | null = null;
  if (input.defaultRiskPercent !== undefined && input.defaultRiskPercent !== null && input.defaultRiskPercent.trim() !== "") {
    const r = input.defaultRiskPercent.trim();
    if (!RISK.test(r) || new Decimal(r).lte(0) || new Decimal(r).gt(100)) return { ok: false, reason: "invalid_input", field: "defaultRiskPercent", message: "Default risk must be above 0 and at most 100 percent." };
    risk = r;
  }
  return { ok: true, value: { ...input, name, currency, startingBalance: balance.toFixed(4), brokerName: broker, defaultInstrument: instrument, defaultRiskPercent: risk, openedOn: input.openedOn } };
}

export async function createAccount(db: AppDatabase, userId: string, input: AccountInput) {
  const checked = validateAccountInput(input);
  if (!checked.ok) return checked;
  const v = checked.value;
  try {
    const [row] = await db
      .insert(s.tradingAccounts)
      .values({
        userId,
        name: v.name,
        type: v.type,
        currency: v.currency,
        startingBalance: v.startingBalance,
        brokerName: v.brokerName,
        openedOn: v.openedOn,
        defaultInstrument: v.defaultInstrument,
        defaultRiskPercent: v.defaultRiskPercent,
      })
      .returning();
    return { ok: true as const, account: row };
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false as const, reason: "duplicate_name" as const, message: "You already have an account with this name." };
    throw err;
  }
}

export async function listAccounts(db: AppDatabase, userId: string) {
  return db.select().from(s.tradingAccounts).where(eq(s.tradingAccounts.userId, userId)).orderBy(asc(s.tradingAccounts.createdAt), asc(s.tradingAccounts.id));
}

/** Returns the account only when it belongs to the user. Otherwise not_found, the same as a missing account. */
export async function getOwnedAccount(db: AppDatabase, userId: string, accountId: string) {
  if (!isUuid(accountId)) return null;
  const [row] = await db
    .select()
    .from(s.tradingAccounts)
    .where(and(eq(s.tradingAccounts.id, accountId), eq(s.tradingAccounts.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function updateAccountStatus(db: AppDatabase, userId: string, accountId: string, status: "active" | "archived") {
  const owned = await getOwnedAccount(db, userId, accountId);
  if (!owned) return { ok: false as const, reason: "not_found" as const, message: "Account not found." };
  const [row] = await db
    .update(s.tradingAccounts)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(s.tradingAccounts.id, accountId), eq(s.tradingAccounts.userId, userId)))
    .returning();
  return { ok: true as const, account: row };
}

export type CashFlowInput = { kind: "deposit" | "withdrawal"; amount: string; occurredAt: Date; note?: string | null };

export async function addCashFlow(db: AppDatabase, userId: string, accountId: string, input: CashFlowInput) {
  const owned = await getOwnedAccount(db, userId, accountId);
  if (!owned) return { ok: false as const, reason: "not_found" as const, message: "Account not found." };
  const amount = parseMoneyInput(input.amount);
  if (!amount || amount.lte(0)) return { ok: false as const, reason: "invalid_input" as const, field: "amount", message: "Amount must be greater than zero, with up to four decimal places." };
  if (Number.isNaN(input.occurredAt.getTime())) return { ok: false as const, reason: "invalid_input" as const, field: "occurredAt", message: "Enter a valid date and time." };
  const note = input.note?.trim() || null;
  if (note && note.length > 200) return { ok: false as const, reason: "invalid_input" as const, field: "note", message: "Note must be 200 characters or fewer." };
  const [row] = await db
    .insert(s.accountTransactions)
    .values({ userId, accountId, kind: input.kind, amount: amount.toFixed(4), occurredAt: input.occurredAt, note })
    .returning();
  return { ok: true as const, transaction: row };
}

export async function listCashFlows(db: AppDatabase, userId: string, accountId: string) {
  const owned = await getOwnedAccount(db, userId, accountId);
  if (!owned) return null;
  return db
    .select()
    .from(s.accountTransactions)
    .where(and(eq(s.accountTransactions.accountId, accountId), eq(s.accountTransactions.userId, userId)))
    .orderBy(asc(s.accountTransactions.occurredAt), asc(s.accountTransactions.id));
}

/**
 * Cash-only balance: starting balance plus deposits minus withdrawals. Trade P&L is added in P4, when trades are
 * stored. Cash flows are never counted as trading profit.
 */
export function cashBalance(startingBalance: string, flows: { kind: string; amount: string }[]): Decimal {
  let total = new Decimal(startingBalance);
  for (const f of flows) {
    const a = new Decimal(f.amount);
    total = f.kind === "deposit" ? total.plus(a) : total.minus(a);
  }
  return total;
}

export type PreferenceInput = {
  displayName?: string | null;
  timezone?: string;
  /** Set true when the user chooses a timezone in Settings; false to follow the browser again. */
  timezoneManual?: boolean;
  preferredCurrency?: string;
  preferredAccountId?: string | null;
  defaultInstrument?: string | null;
  favouriteInstruments?: string[];
  defaultRiskPercent?: string | null;
};

/** Defaults used when no preference row exists yet. Timezone defaults to UTC until the browser's zone is saved. */
export const DEFAULT_PREFERENCES = {
  timezone: "UTC",
  preferredCurrency: "USD",
  preferredAccountId: null,
  defaultInstrument: null,
  favouriteInstruments: [] as string[],
  defaultRiskPercent: null,
} as const;

export async function getPreferences(db: AppDatabase, userId: string) {
  const [prefs] = await db.select().from(s.userPreferences).where(eq(s.userPreferences.userId, userId)).limit(1);
  const [profile] = await db.select().from(s.profiles).where(eq(s.profiles.userId, userId)).limit(1);
  return { prefs: prefs ?? { userId, ...DEFAULT_PREFERENCES, updatedAt: null }, displayName: profile?.displayName ?? null };
}

export async function updatePreferences(db: AppDatabase, userId: string, input: PreferenceInput): Promise<Problem | { ok: true }> {
  if (input.timezone !== undefined && !isValidTimeZone(input.timezone)) {
    return { ok: false, reason: "invalid_input", field: "timezone", message: "Choose a valid timezone." };
  }
  if (input.preferredCurrency !== undefined && !/^[A-Z]{3}$/.test(input.preferredCurrency)) {
    return { ok: false, reason: "invalid_input", field: "preferredCurrency", message: "Currency must be a three-letter code." };
  }
  const displayName = input.displayName === undefined ? undefined : input.displayName?.trim() || null;
  if (displayName && displayName.length > 60) return { ok: false, reason: "invalid_input", field: "displayName", message: "Display name must be 60 characters or fewer." };
  if (input.preferredAccountId) {
    const owned = await getOwnedAccount(db, userId, input.preferredAccountId);
    if (!owned) return { ok: false, reason: "not_found", message: "Account not found." };
  }
  let risk: string | null | undefined;
  if (input.defaultRiskPercent !== undefined) {
    const r = input.defaultRiskPercent?.trim() || null;
    if (r !== null && (!RISK.test(r) || new Decimal(r).lte(0) || new Decimal(r).gt(100))) {
      return { ok: false, reason: "invalid_input", field: "defaultRiskPercent", message: "Default risk must be above 0 and at most 100 percent." };
    }
    risk = r;
  }
  const favourites = input.favouriteInstruments?.map((x) => x.trim().toUpperCase()).filter(Boolean);
  if (favourites && (favourites.length > 20 || favourites.some((x) => !/^[A-Z0-9._\/-]{1,20}$/.test(x)))) {
    return { ok: false, reason: "invalid_input", field: "favouriteInstruments", message: "Up to 20 instrument symbols, letters and digits only." };
  }

  await db.transaction(async (tx) => {
    if (displayName !== undefined) {
      await tx.insert(s.profiles).values({ userId, displayName }).onConflictDoUpdate({ target: s.profiles.userId, set: { displayName, updatedAt: new Date() } });
    }
    // Choosing a timezone is a manual override unless the caller says otherwise. Following the browser clears it.
    const manual = input.timezoneManual ?? (input.timezone !== undefined ? true : undefined);
    const prefValues = {
      timezone: input.timezone,
      timezoneManual: manual,
      preferredCurrency: input.preferredCurrency,
      preferredAccountId: input.preferredAccountId,
      defaultInstrument: input.defaultInstrument === undefined ? undefined : input.defaultInstrument?.trim().toUpperCase() || null,
      favouriteInstruments: favourites,
      defaultRiskPercent: risk,
    };
    const set = Object.fromEntries(Object.entries(prefValues).filter(([, v]) => v !== undefined));
    await tx
      .insert(s.userPreferences)
      .values({ userId, ...set })
      .onConflictDoUpdate({ target: s.userPreferences.userId, set: { ...set, updatedAt: new Date() } });
  });
  return { ok: true };
}

/** Recent accounts first, for the dashboard overview. */
export async function recentAccounts(db: AppDatabase, userId: string, limit = 5) {
  return db.select().from(s.tradingAccounts).where(eq(s.tradingAccounts.userId, userId)).orderBy(desc(s.tradingAccounts.createdAt)).limit(limit);
}

function isUniqueViolation(err: unknown): boolean {
  const text = [String(err), String((err as { cause?: unknown })?.cause ?? "")].join(" ");
  return text.includes("trading_accounts_user_name_unique") || /duplicate key value/i.test(text);
}
