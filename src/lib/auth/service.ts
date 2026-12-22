import { and, eq, isNull, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db/types";
import * as s from "@/db/schema";
import { checkPasswordPolicy, DUMMY_HASH_PROMISE, hashPassword, verifyPassword } from "./password";
import { hashToken, newToken } from "./tokens";
import { consumeAttempt } from "./rate-limit";
import { EmailNotConfiguredError, sendEmail } from "./email";
import { SITE } from "@/lib/site-config";

const SITE_URL_FOR_EMAIL = SITE.url;

/**
 * Authentication service. Every function takes the database as a parameter, so it runs against the production
 * database and against the in-process test database without change.
 *
 * Account enumeration: registration, sign-in failures and password recovery respond the same way whether or not an
 * account exists. The person who owns the address is told by email when someone tries to register it again.
 */

export const SESSION_TTL_DAYS = 14;
const SESSION_TOUCH_INTERVAL_MS = 24 * 60 * 60 * 1000;
const VERIFY_TTL_HOURS = 24;
const RESET_TTL_HOURS = 1;
const SIGN_IN_LIMIT = { limit: 5, windowMinutes: 15 };
const RESET_LIMIT = { limit: 5, windowMinutes: 60 };
const REGISTER_LIMIT = { limit: 5, windowMinutes: 60 };

export function normaliseEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isPlausibleEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export type RegisterOutcome =
  | { ok: true; verificationEmailSent: boolean }
  | { ok: false; reason: "invalid_email" | "weak_password" | "password_too_long" | "rate_limited" };

/** Optional request context. clientKey is set only when a trusted proxy supplies the address (see client-key.ts). */
export type RequestContext = { clientKey?: string | null };

const IP_SIGN_IN_LIMIT = { limit: 50, windowMinutes: 15 };
const IP_REGISTER_LIMIT = { limit: 20, windowMinutes: 60 };
const IP_RESET_LIMIT = { limit: 20, windowMinutes: 60 };

export async function registerUser(
  db: AppDatabase,
  input: { email: string; password: string },
  context: RequestContext = {},
): Promise<RegisterOutcome> {
  const email = normaliseEmail(input.email);
  if (!isPlausibleEmail(email)) return { ok: false, reason: "invalid_email" };
  const policy = checkPasswordPolicy(input.password);
  if (!policy.ok) return { ok: false, reason: policy.reason === "too_long" ? "password_too_long" : "weak_password" };

  const limit = await consumeAttempt(db, `register:${email}`, REGISTER_LIMIT);
  if (!limit.allowed) return { ok: false, reason: "rate_limited" };
  if (context.clientKey && !(await consumeAttempt(db, `register-ip:${context.clientKey}`, IP_REGISTER_LIMIT)).allowed) {
    return { ok: false, reason: "rate_limited" };
  }

  const existing = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email)).limit(1);
  if (existing.length > 0) {
    // Do not reveal the account. Tell the owner instead. A failed notice is not an error for the caller.
    await trySend({ to: email, subject: "Your Trading From Zero account", text: "Someone tried to create an account with this address. If it was you, sign in instead. If not, you can ignore this message." });
    return { ok: true, verificationEmailSent: false };
  }

  const passwordHash = await hashPassword(input.password);
  const [user] = await db.insert(s.users).values({ email, passwordHash }).returning({ id: s.users.id });
  await db.insert(s.profiles).values({ userId: user.id });
  await db.insert(s.userPreferences).values({ userId: user.id });

  const sent = await issueToken(db, user.id, "verify_email", VERIFY_TTL_HOURS);
  const verificationEmailSent = sent ? await trySend({
    to: email,
    subject: "Confirm your email address",
    text: `Confirm your email address within ${VERIFY_TTL_HOURS} hours:\n${SITE_URL_FOR_EMAIL}/verify-email?token=${sent}\n\nIf you did not create an account, ignore this message.`,
  }) : false;
  return { ok: true, verificationEmailSent };
}

export type SignInOutcome =
  | { ok: true; userId: string; emailVerified: boolean }
  | { ok: false; reason: "invalid_credentials" | "rate_limited" };

export async function authenticate(
  db: AppDatabase,
  input: { email: string; password: string },
  context: RequestContext = {},
): Promise<SignInOutcome> {
  const email = normaliseEmail(input.email);
  const limit = await consumeAttempt(db, `signin:${email}`, SIGN_IN_LIMIT);
  if (!limit.allowed) return { ok: false, reason: "rate_limited" };
  if (context.clientKey && !(await consumeAttempt(db, `signin-ip:${context.clientKey}`, IP_SIGN_IN_LIMIT)).allowed) {
    return { ok: false, reason: "rate_limited" };
  }

  const [user] = await db.select().from(s.users).where(eq(s.users.email, email)).limit(1);
  // Verify against a dummy hash when the account does not exist, so timing does not reveal it.
  const hash = user?.passwordHash ?? (await DUMMY_HASH_PROMISE);
  const valid = await verifyPassword(input.password, hash);
  if (!user || !user.passwordHash || !valid) return { ok: false, reason: "invalid_credentials" };
  return { ok: true, userId: user.id, emailVerified: user.emailVerifiedAt !== null };
}

export async function createSession(db: AppDatabase, userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(s.sessions).values({ userId, tokenHash: hashToken(token), expiresAt });
  return { token, expiresAt };
}

export type SessionUser = { userId: string; email: string; emailVerified: boolean };

/** Returns the signed-in user for a token, or null if the token is unknown or expired. Expired rows are removed. */
export async function resolveSession(db: AppDatabase, token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const rows = await db
    .select({ session: s.sessions, user: s.users })
    .from(s.sessions)
    .innerJoin(s.users, eq(s.users.id, s.sessions.userId))
    .where(eq(s.sessions.tokenHash, tokenHash))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.session.expiresAt.getTime() <= Date.now()) {
    await db.delete(s.sessions).where(eq(s.sessions.id, row.session.id));
    return null;
  }
  if (Date.now() - row.session.lastSeenAt.getTime() > SESSION_TOUCH_INTERVAL_MS) {
    await db.update(s.sessions).set({ lastSeenAt: new Date() }).where(eq(s.sessions.id, row.session.id));
  }
  return { userId: row.user.id, email: row.user.email, emailVerified: row.user.emailVerifiedAt !== null };
}

export async function destroySession(db: AppDatabase, token: string | undefined): Promise<void> {
  if (!token) return;
  await db.delete(s.sessions).where(eq(s.sessions.tokenHash, hashToken(token)));
}

export async function destroyAllSessions(db: AppDatabase, userId: string): Promise<void> {
  await db.delete(s.sessions).where(eq(s.sessions.userId, userId));
}

export type TokenOutcome = { ok: true } | { ok: false; reason: "invalid_or_expired" | "weak_password" | "password_too_long" };

/** Marks the address verified. Each token is single-use and expires. */
export async function verifyEmailToken(db: AppDatabase, token: string): Promise<TokenOutcome> {
  const row = await consumeToken(db, token, "verify_email");
  if (!row) return { ok: false, reason: "invalid_or_expired" };
  await db.update(s.users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(s.users.id, row.userId));
  return { ok: true };
}

/** Always returns the same result, so the response does not reveal whether the address is registered. */
export async function requestPasswordReset(
  db: AppDatabase,
  rawEmail: string,
  context: RequestContext = {},
): Promise<{ ok: true } | { ok: false; reason: "rate_limited" }> {
  const email = normaliseEmail(rawEmail);
  const limit = await consumeAttempt(db, `reset:${email}`, RESET_LIMIT);
  if (!limit.allowed) return { ok: false, reason: "rate_limited" };
  if (context.clientKey && !(await consumeAttempt(db, `reset-ip:${context.clientKey}`, IP_RESET_LIMIT)).allowed) {
    return { ok: false, reason: "rate_limited" };
  }
  const [user] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email)).limit(1);
  if (user) {
    const token = await issueToken(db, user.id, "reset_password", RESET_TTL_HOURS);
    if (token) {
      await trySend({
        to: email,
        subject: "Reset your password",
        text: `Reset your password within ${RESET_TTL_HOURS} hour:\n${SITE_URL_FOR_EMAIL}/reset-password?token=${token}\n\nIf you did not ask for this, ignore this message. Your password is unchanged.`,
      });
    }
  }
  return { ok: true };
}

/** Sets a new password, consumes the token and signs the account out everywhere. */
export async function resetPassword(db: AppDatabase, token: string, newPassword: string): Promise<TokenOutcome> {
  const policy = checkPasswordPolicy(newPassword);
  if (!policy.ok) return { ok: false, reason: policy.reason === "too_long" ? "password_too_long" : "weak_password" };
  const row = await consumeToken(db, token, "reset_password");
  if (!row) return { ok: false, reason: "invalid_or_expired" };
  const passwordHash = await hashPassword(newPassword);
  await db.update(s.users).set({ passwordHash, updatedAt: new Date() }).where(eq(s.users.id, row.userId));
  await destroyAllSessions(db, row.userId);
  return { ok: true };
}

/**
 * Deletes the account and everything it owns. The caller must have confirmed the password and the typed phrase.
 * Deletion cascades to sessions, tokens, profile, preferences, accounts, trades, reviews, attachments metadata and
 * enrolments. Stored files are not rows, so the caller passes `beforeDelete` to remove them first. Audit events the account created keep their content but lose the actor link. Backups are outside this
 * function and are subject to the provider's retention period.
 */
export async function deleteUserAccount(
  db: AppDatabase,
  input: { userId: string; password: string; beforeDelete?: (userId: string) => Promise<void> },
): Promise<{ ok: true } | { ok: false; reason: "invalid_password" | "rate_limited" | "has_orders" }> {
  const [user] = await db.select().from(s.users).where(eq(s.users.id, input.userId)).limit(1);
  if (!user) return { ok: false, reason: "invalid_password" };
  // Password guesses are limited per account, so a stolen session cannot test passwords without limit.
  const attempt = await consumeAttempt(db, `delete:${input.userId}`, SIGN_IN_LIMIT);
  if (!attempt.allowed) return { ok: false, reason: "rate_limited" };
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) return { ok: false, reason: "invalid_password" };
  // Order and payment records are kept under a restrict rule, so an account that has any cannot be deleted here.
  // Checked before any file is removed, so a refusal leaves everything in place.
  const [order] = await db.select({ id: s.orders.id }).from(s.orders).where(eq(s.orders.userId, input.userId)).limit(1);
  if (order) return { ok: false, reason: "has_orders" };
  // Runs only after the password is confirmed. If it throws, the account is left in place.
  if (input.beforeDelete) await input.beforeDelete(input.userId);
  const email = user.email.trim().toLowerCase();
  await db.transaction(async (tx) => {
    // Rate-limit keys and the newsletter list hold the email address, and have no link to the account.
    await tx.delete(s.rateLimitBuckets).where(
      sql`${s.rateLimitBuckets.key} in (${`register:${email}`}, ${`signin:${email}`}, ${`reset:${email}`})`,
    );
    await tx.delete(s.newsletterSubscribers).where(sql`lower(${s.newsletterSubscribers.email}) = ${email}`);
    await tx.delete(s.users).where(eq(s.users.id, input.userId));
  });
  return { ok: true };
}

async function issueToken(db: AppDatabase, userId: string, purpose: "verify_email" | "reset_password", ttlHours: number): Promise<string | null> {
  // A new token replaces any unused one of the same purpose, so only the latest link works.
  await db
    .update(s.authTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(s.authTokens.userId, userId), eq(s.authTokens.purpose, purpose), isNull(s.authTokens.usedAt)));
  const token = newToken();
  await db.insert(s.authTokens).values({
    userId,
    purpose,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ttlHours * 60 * 60 * 1000),
  });
  return token;
}

/** Atomically marks a valid, unused, unexpired token as used. Returns its user, or null. */
async function consumeToken(db: AppDatabase, token: string, purpose: "verify_email" | "reset_password"): Promise<{ userId: string } | null> {
  const rows = await db
    .update(s.authTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(s.authTokens.tokenHash, hashToken(token)),
        eq(s.authTokens.purpose, purpose),
        isNull(s.authTokens.usedAt),
        sql`${s.authTokens.expiresAt} > now()`,
      ),
    )
    .returning({ userId: s.authTokens.userId });
  return rows[0] ?? null;
}

async function trySend(message: { to: string; subject: string; text: string }): Promise<boolean> {
  try {
    await sendEmail(message);
    return true;
  } catch (err) {
    if (err instanceof EmailNotConfiguredError) return false;
    throw err;
  }
}

/** Sends a fresh verification link to a signed-in, unverified user. Returns whether an email was sent. */
export async function resendVerification(db: AppDatabase, userId: string): Promise<{ ok: true; sent: boolean }> {
  const [user] = await db.select().from(s.users).where(eq(s.users.id, userId)).limit(1);
  if (!user || user.emailVerifiedAt) return { ok: true, sent: false };
  const token = await issueToken(db, userId, "verify_email", VERIFY_TTL_HOURS);
  const sent = await trySend({
    to: user.email,
    subject: "Confirm your email address",
    text: `Confirm your email address within ${VERIFY_TTL_HOURS} hours:\n${SITE_URL_FOR_EMAIL}/verify-email?token=${token}\n\nIf you did not create an account, ignore this message.`,
  });
  return { ok: true, sent };
}
