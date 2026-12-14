"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { addCashFlow, createAccount, updateAccountStatus, updatePreferences, type AccountType } from "@/lib/accounts/service";
import { fail, succeed, type FormState } from "@/lib/form-state";

/**
 * Workspace actions. Each one takes the user from the server session. Form fields never supply the owner.
 * Ownership is enforced in the accounts service, which reports other users' records as not found.
 */

function text(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

async function requireUserId(): Promise<string | null> {
  const user = await currentUser();
  return user && user.emailVerified ? user.userId : null;
}

export async function createAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address to create an account.");
  const db = await getDb();
  const result = await createAccount(db, userId, {
    name: text(formData, "name"),
    type: text(formData, "type") as AccountType,
    currency: text(formData, "currency"),
    startingBalance: text(formData, "startingBalance"),
    openedOn: text(formData, "openedOn"),
    brokerName: text(formData, "brokerName") || null,
    defaultInstrument: text(formData, "defaultInstrument") || null,
    defaultRiskPercent: text(formData, "defaultRiskPercent") || null,
  });
  if (!result.ok) {
    if (result.reason === "duplicate_name") return fail(result.message, { name: result.message });
    return fail(result.message, result.field ? { [result.field]: result.message } : undefined);
  }
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard");
  return succeed(`Account "${result.account.name}" created.`);
}

export async function setAccountStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const status = text(formData, "status") === "archived" ? "archived" : "active";
  const db = await getDb();
  const result = await updateAccountStatus(db, userId, text(formData, "accountId"), status);
  if (!result.ok) return fail(result.message);
  revalidatePath("/dashboard/accounts");
  return succeed(status === "archived" ? "Account archived. Its records are kept." : "Account reactivated.");
}

export async function addCashFlowAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const kind = text(formData, "kind") === "withdrawal" ? "withdrawal" : "deposit";
  const occurred = new Date(text(formData, "occurredAt"));
  const db = await getDb();
  const result = await addCashFlow(db, userId, text(formData, "accountId"), {
    kind,
    amount: text(formData, "amount"),
    occurredAt: occurred,
    note: text(formData, "note") || null,
  });
  if (!result.ok) {
    return fail(result.message, result.field ? { [result.field]: result.message } : undefined);
  }
  revalidatePath(`/dashboard/accounts/${text(formData, "accountId")}`);
  return succeed(kind === "deposit" ? "Deposit recorded. It changes the balance, not trading performance." : "Withdrawal recorded. It changes the balance, not trading performance.");
}

export async function updateSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  if (!userId) return fail("Sign in with a confirmed email address.");
  const favourites = text(formData, "favouriteInstruments")
    .split(/[,\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const db = await getDb();
  const result = await updatePreferences(db, userId, {
    displayName: text(formData, "displayName"),
    timezone: text(formData, "timezone") || undefined,
    preferredCurrency: text(formData, "preferredCurrency") || undefined,
    defaultInstrument: text(formData, "defaultInstrument") || null,
    defaultRiskPercent: text(formData, "defaultRiskPercent") || null,
    favouriteInstruments: favourites,
    preferredAccountId: text(formData, "preferredAccountId") || null,
  });
  if (!result.ok) return fail(result.message, { [result.field ?? "settings"]: result.message });
  revalidatePath("/dashboard/settings");
  return succeed("Settings saved.");
}
