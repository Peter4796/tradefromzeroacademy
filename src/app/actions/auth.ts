"use server";

import { headers } from "next/headers";
import { clientKey } from "@/lib/auth/client-key";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import {
  authenticate,
  createSession,
  deleteUserAccount,
  destroySession,
  registerUser,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  verifyEmailToken,
} from "@/lib/auth/service";
import { clearSessionCookie, currentUser, readSessionToken, setSessionCookie } from "@/lib/auth/session-cookie";
import { registrationOpen, REGISTRATION_CLOSED_MESSAGE } from "@/lib/auth/registration-policy";
import { purgeUserAttachments } from "@/lib/journal/attachments-service";
import { getAttachmentStore } from "@/lib/storage/attachment-store";
import { fail, safeNextPath, succeed, type FormState } from "@/lib/form-state";

function text(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!registrationOpen()) return fail(REGISTRATION_CLOSED_MESSAGE);
  const email = text(formData, "email");
  const password = text(formData, "password");
  const db = await getDb();
  const result = await registerUser(db, { email, password }, { clientKey: clientKey(await headers()) });
  if (!result.ok) {
    switch (result.reason) {
      case "invalid_email":
        return fail("Enter a valid email address.", { email: "Enter a valid email address." });
      case "weak_password":
        return fail("Use at least 12 characters for your password.", { password: "Use at least 12 characters." });
      case "password_too_long":
        return fail("Passwords can be up to 256 characters.", { password: "Too long." });
      case "rate_limited":
        return fail("Too many attempts for this address. Wait before trying again.");
    }
  }
  if (!result.verificationEmailSent) {
    // Same message whether the account is new or already exists, so the form does not reveal registration.
    return succeed("If this address can be used to register, a confirmation email is on its way. Check your inbox. Email delivery may be unavailable in this environment.");
  }
  return succeed("Check your inbox for a confirmation link. You need to confirm your email before using the workspace.");
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, "email");
  const password = text(formData, "password");
  const next = safeNextPath(formData.get("next"));
  const db = await getDb();
  const result = await authenticate(db, { email, password }, { clientKey: clientKey(await headers()) });
  if (!result.ok) {
    if (result.reason === "rate_limited") return fail("Too many sign-in attempts. Wait 15 minutes and try again.");
    return fail("Email or password is not correct.");
  }
  const session = await createSession(db, result.userId);
  await setSessionCookie(session.token, session.expiresAt);
  redirect(result.emailVerified ? next : "/verify-email");
}

export async function signOutAction(): Promise<void> {
  const db = await getDb();
  await destroySession(db, await readSessionToken());
  await clearSessionCookie();
  redirect("/");
}

export async function requestResetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const db = await getDb();
  const result = await requestPasswordReset(db, text(formData, "email"), { clientKey: clientKey(await headers()) });
  if (!result.ok) return fail("Too many requests for this address. Wait an hour and try again.");
  return succeed("If an account exists for this address, a reset link has been sent. The link expires in one hour.");
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = text(formData, "token");
  const password = text(formData, "password");
  if (!token) return fail("This reset link is missing its token. Request a new one.");
  const db = await getDb();
  const result = await resetPassword(db, token, password);
  if (!result.ok) {
    if (result.reason === "invalid_or_expired") return fail("This reset link has expired or was already used. Request a new one.");
    if (result.reason === "weak_password") return fail("Use at least 12 characters for your new password.", { password: "Use at least 12 characters." });
    return fail("Passwords can be up to 256 characters.", { password: "Too long." });
  }
  return succeed("Your password has been changed. All other sessions were signed out. You can now sign in.");
}

export async function confirmEmailAction(formData: FormData): Promise<void> {
  const token = text(formData, "token");
  const db = await getDb();
  const result = await verifyEmailToken(db, token);
  if (!result.ok) redirect("/verify-email?status=invalid");
  // The user may not be signed in on this device. Sending them to sign in keeps the flow simple and safe.
  redirect("/sign-in?verified=1");
}

export async function resendVerificationAction(): Promise<FormState> {
  const user = await currentUser();
  if (!user) return fail("Sign in to request a new confirmation email.");
  if (user.emailVerified) return succeed("Your email address is already confirmed.");
  const db = await getDb();
  const result = await resendVerification(db, user.userId);
  if (!result.sent) return fail("Email delivery is not available right now. Try again later.");
  return succeed("A new confirmation link has been sent. Earlier links no longer work.");
}

export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return fail("Sign in to delete your account.");
  if (text(formData, "confirm") !== "DELETE") return fail("Type DELETE exactly to confirm.", { confirm: "Type DELETE to confirm." });
  const db = await getDb();
  let result: Awaited<ReturnType<typeof deleteUserAccount>>;
  try {
    result = await deleteUserAccount(db, {
      userId: user.userId,
      password: text(formData, "password"),
      beforeDelete: async (userId) => {
        await purgeUserAttachments(db, getAttachmentStore(), userId);
      },
    });
  } catch {
    return fail("Your screenshots could not all be removed, so your account has not been deleted. Try again in a few minutes.");
  }
  if (!result.ok) return fail("The password is not correct, so nothing was deleted.", { password: "Password not correct." });
  await clearSessionCookie();
  redirect("/?deleted=1");
}
