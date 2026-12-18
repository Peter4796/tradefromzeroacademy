"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { fail, succeed, type FormState } from "@/lib/form-state";
import { BEHAVIOUR_FLAGS, type TradeFormInput } from "@/lib/journal/trade-input";
import { createTrade, updateTrade, deleteTrade } from "@/lib/journal/trades-service";
import { createStrategy, updateStrategyRules, setStrategyArchived } from "@/lib/journal/strategies-service";
import { saveDailyReflection, saveWeeklyReview, saveMonthlyReview } from "@/lib/journal/reflections-service";
import { getAttachmentStore } from "@/lib/storage/attachment-store";
import { getPreferences } from "@/lib/accounts/service";
import { resolveTimezone } from "@/lib/journal/timezone";

/**
 * Journal actions. Every action takes the user from the server session. Form fields never name an owner.
 * Errors name the field and say what to change; they never reveal another user's records.
 */

export type TradeState = FormState & { tradeId?: string; duplicate?: boolean };

function text(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

async function requireUserId(): Promise<string | null> {
  const user = await currentUser();
  return user && user.emailVerified ? user.userId : null;
}

/** Reads the trade form. Every value stays a raw string until the shared validator checks it. */
function parseTradeForm(formData: FormData): TradeFormInput {
  const flags = Object.fromEntries(BEHAVIOUR_FLAGS.map((f) => [f.key, text(formData, `flag_${f.key}`)])) as Partial<Record<(typeof BEHAVIOUR_FLAGS)[number]["key"], string>>;
  return {
    accountId: text(formData, "accountId"),
    instrument: text(formData, "instrument"),
    side: text(formData, "side"),
    closedLocal: text(formData, "closedLocal"),
    timezone: text(formData, "timezone"),
    netPnl: text(formData, "netPnl"),
    grossPnl: text(formData, "grossPnl"),
    commission: text(formData, "commission"),
    swap: text(formData, "swap"),
    otherCosts: text(formData, "otherCosts"),
    entryPrice: text(formData, "entryPrice"),
    exitPrice: text(formData, "exitPrice"),
    quantity: text(formData, "quantity"),
    stopPrice: text(formData, "stopPrice"),
    takePrice: text(formData, "takePrice"),
    plannedRisk: text(formData, "plannedRisk"),
    openedLocal: text(formData, "openedLocal"),
    session: text(formData, "session"),
    strategyId: text(formData, "strategyId"),
    timeframe: text(formData, "timeframe"),
    emotionalState: text(formData, "emotionalState"),
    planFollowed: text(formData, "planFollowed"),
    flags,
    mistakes: text(formData, "mistakes"),
    lessons: text(formData, "lessons"),
    notes: text(formData, "notes"),
    tags: text(formData, "tags"),
    clientRequestId: text(formData, "clientRequestId"),
    version: text(formData, "version"),
  };
}

/** The zone the server uses for this user: a manual Settings choice, else the browser's zone, else the saved zone. */
async function timezoneFor(prefsZone: string, manual: boolean): Promise<string> {
  const store = await cookies();
  return resolveTimezone({ timezone: prefsZone, timezoneManual: manual }, store.get("tfz_tz")?.value);
}

function revalidateJournal() {
  for (const p of ["/dashboard/journal", "/dashboard/trades", "/dashboard/calendar", "/dashboard/analytics", "/dashboard"]) revalidatePath(p);
}

export async function createTradeAction(_prev: TradeState, formData: FormData): Promise<TradeState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address to keep a journal.");
  const db = await getDb();
  const prefs = (await getPreferences(db, userId)).prefs;
  const input = parseTradeForm(formData);
  input.timezone = await timezoneFor(prefs.timezone, prefs.timezoneManual);
  const result = await createTrade(db, userId, input);
  if (!result.ok) {
    if (result.reason === "invalid_input") return fail(result.message, result.errors);
    return fail(result.message);
  }
  revalidateJournal();
  return {
    status: "ok",
    tradeId: result.trade.id,
    duplicate: result.duplicate,
    message: result.duplicate ? "This trade was already saved. Nothing new was added." : "Trade saved.",
  };
}

export async function updateTradeAction(_prev: TradeState, formData: FormData): Promise<TradeState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const tradeId = text(formData, "tradeId");
  const db = await getDb();
  const prefs = (await getPreferences(db, userId)).prefs;
  const input = parseTradeForm(formData);
  input.timezone = await timezoneFor(prefs.timezone, prefs.timezoneManual);
  const result = await updateTrade(db, userId, tradeId, input);
  if (!result.ok) {
    if (result.reason === "invalid_input") return fail(result.message, result.errors);
    return fail(result.message);
  }
  revalidateJournal();
  revalidatePath(`/dashboard/trades/${tradeId}`);
  return { status: "ok", tradeId, message: "Changes saved." };
}

export async function deleteTradeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  if (text(formData, "confirm") !== "yes") return fail("Tick the box to confirm you want to delete this trade.");
  const db = await getDb();
  const result = await deleteTrade(db, userId, text(formData, "tradeId"));
  if (!result.ok) return fail(result.message);
  // Remove stored screenshots after the rows are gone. A failed file removal leaves no database reference.
  const store = getAttachmentStore();
  await Promise.all(result.storageKeys.map((k) => store.delete(k).catch(() => undefined)));
  revalidateJournal();
  redirect("/dashboard/trades?deleted=1");
}

export async function createStrategyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const db = await getDb();
  const result = await createStrategy(db, userId, text(formData, "name"), text(formData, "description") || null);
  if (!result.ok) return fail(result.message, result.field ? { [result.field]: result.message } : undefined);
  revalidatePath("/dashboard/strategies");
  return succeed(`Strategy "${result.strategy.name}" added.`);
}

export async function updateStrategyRulesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const db = await getDb();
  const result = await updateStrategyRules(db, userId, text(formData, "strategyId"), text(formData, "description") || null);
  if (!result.ok) return fail(result.message, "field" in result && result.field ? { [result.field]: result.message } : undefined);
  revalidatePath("/dashboard/strategies");
  return succeed(result.created ? `Rules saved as version ${result.versionNumber}. Earlier trades keep the version they used.` : "No change to the rules.");
}

export async function setStrategyArchivedAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const db = await getDb();
  const result = await setStrategyArchived(db, userId, text(formData, "strategyId"), text(formData, "archived") === "yes");
  if (!result.ok) return fail(result.message);
  revalidatePath("/dashboard/strategies");
  return succeed(text(formData, "archived") === "yes" ? "Strategy archived. Its trades are kept." : "Strategy restored.");
}

export async function saveReflectionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const db = await getDb();
  const kind = text(formData, "kind");
  const body = text(formData, "body");
  const key = text(formData, "key");
  const result =
    kind === "weekly"
      ? await saveWeeklyReview(db, userId, key, body)
      : kind === "monthly"
        ? await saveMonthlyReview(db, userId, key, body)
        : await saveDailyReflection(db, userId, key, body);
  if (!result.ok) return fail(result.message, { [result.field]: result.message });
  revalidatePath("/dashboard/reviews");
  return succeed(result.saved ? "Reflection saved." : "Reflection cleared.");
}
