import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { createTestDb } from "@/db/test-db";
import * as s from "@/db/schema";
import {
  authenticate,
  createSession,
  deleteUserAccount,
  destroySession,
  registerUser,
  requestPasswordReset,
  resetPassword,
  resolveSession,
  verifyEmailToken,
} from "./service";
import { devOutbox, resetEmailSenderForTests } from "./email";
import { hashToken } from "./tokens";

type Ctx = Awaited<ReturnType<typeof createTestDb>>;
let ctx: Ctx;
const GOOD_PASSWORD = "correct horse battery";
const NEW_PASSWORD = "a new long passphrase";

beforeAll(async () => {
  ctx = await createTestDb();
});
afterAll(async () => {
  await ctx.close();
});
beforeEach(() => {
  resetEmailSenderForTests();
});

/** Extracts the token from the most recent email containing a link with ?token=. */
function tokenFromLatestEmail(): string {
  const mail = devOutbox();
  const last = mail[mail.length - 1];
  const match = last.text.match(/token=([A-Za-z0-9_-]+)/);
  if (!match) throw new Error("no token in the latest email");
  return match[1];
}

let n = 0;
function uniqueEmail() {
  n++;
  return `person${n}@example.com`;
}

describe("registration", () => {
  it("rejects an invalid email address", async () => {
    expect(await registerUser(ctx.db, { email: "not-an-email", password: GOOD_PASSWORD })).toEqual({ ok: false, reason: "invalid_email" });
  });

  it("rejects a password shorter than 12 characters and does not create the account", async () => {
    const email = uniqueEmail();
    expect(await registerUser(ctx.db, { email, password: "short" })).toEqual({ ok: false, reason: "weak_password" });
    const rows = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    expect(rows).toHaveLength(0);
  });

  it("stores the address in lower case, hashes the password, and sends a verification link", async () => {
    const email = "Mixed.Case@Example.COM";
    const result = await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    expect(result).toEqual({ ok: true, verificationEmailSent: true });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, "mixed.case@example.com"));
    expect(user).toBeTruthy();
    expect(user.passwordHash).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(user.passwordHash).not.toContain(GOOD_PASSWORD);
    expect(user.emailVerifiedAt).toBeNull();
    expect(devOutbox()[devOutbox().length - 1].to).toBe("mixed.case@example.com");
  });

  it("does not reveal an existing account: the second attempt succeeds the same way and creates no row", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const before = await ctx.db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    const second = await registerUser(ctx.db, { email, password: "another long password" });
    expect(second).toEqual({ ok: true, verificationEmailSent: false });
    const after = await ctx.db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    expect(after).toHaveLength(before.length);
    expect(devOutbox()[devOutbox().length - 1].subject).toBe("Your Trading From Zero account");
  });

  it("rate-limits registration attempts for one address", async () => {
    const email = uniqueEmail();
    const results = [];
    for (let i = 0; i < 6; i++) results.push((await registerUser(ctx.db, { email, password: GOOD_PASSWORD })).ok);
    expect(results.slice(0, 5).every(Boolean)).toBe(true);
    expect(results[5]).toBe(false);
  });
});

describe("verification", () => {
  it("accepts a valid token once, and refuses the same token again", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const token = tokenFromLatestEmail();
    expect(await verifyEmailToken(ctx.db, token)).toEqual({ ok: true });
    expect(await verifyEmailToken(ctx.db, token)).toEqual({ ok: false, reason: "invalid_or_expired" });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    expect(user.emailVerifiedAt).not.toBeNull();
  });

  it("refuses an expired token", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const token = tokenFromLatestEmail();
    await ctx.db.update(s.authTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(s.authTokens.tokenHash, hashToken(token)));
    expect(await verifyEmailToken(ctx.db, token)).toEqual({ ok: false, reason: "invalid_or_expired" });
  });

  it("refuses a made-up token", async () => {
    expect(await verifyEmailToken(ctx.db, "not-a-real-token")).toEqual({ ok: false, reason: "invalid_or_expired" });
  });
});

describe("sign-in", () => {
  it("returns the same failure for a wrong password and for an unknown address", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const wrong = await authenticate(ctx.db, { email, password: "wrong password here" });
    const unknown = await authenticate(ctx.db, { email: uniqueEmail(), password: "wrong password here" });
    expect(wrong).toEqual({ ok: false, reason: "invalid_credentials" });
    expect(unknown).toEqual({ ok: false, reason: "invalid_credentials" });
  });

  it("signs in with the right password and reports the verification state", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const result = await authenticate(ctx.db, { email: email.toUpperCase(), password: GOOD_PASSWORD });
    expect(result).toMatchObject({ ok: true, emailVerified: false });
  });

  it("locks out after five failed attempts within the window", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    for (let i = 0; i < 5; i++) await authenticate(ctx.db, { email, password: "wrong password here" });
    expect(await authenticate(ctx.db, { email, password: GOOD_PASSWORD })).toEqual({ ok: false, reason: "rate_limited" });
  });
});

describe("sessions", () => {
  it("resolves a fresh session and stores only the hash of the token", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    const { token } = await createSession(ctx.db, user.id);
    const resolved = await resolveSession(ctx.db, token);
    expect(resolved).toMatchObject({ userId: user.id, email });
    const raw = await ctx.db.select({ tokenHash: s.sessions.tokenHash }).from(s.sessions).where(eq(s.sessions.userId, user.id));
    expect(raw.map((r) => r.tokenHash)).not.toContain(token);
    expect(raw.map((r) => r.tokenHash)).toContain(hashToken(token));
  });

  it("returns null for an unknown, missing, or destroyed session", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    const { token } = await createSession(ctx.db, user.id);
    expect(await resolveSession(ctx.db, "unknown-token")).toBeNull();
    expect(await resolveSession(ctx.db, undefined)).toBeNull();
    await destroySession(ctx.db, token);
    expect(await resolveSession(ctx.db, token)).toBeNull();
  });

  it("refuses an expired session and removes it", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    const { token } = await createSession(ctx.db, user.id);
    await ctx.db.update(s.sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(s.sessions.tokenHash, hashToken(token)));
    expect(await resolveSession(ctx.db, token)).toBeNull();
    const left = await ctx.db.select().from(s.sessions).where(eq(s.sessions.tokenHash, hashToken(token)));
    expect(left).toHaveLength(0);
  });
});

describe("password reset", () => {
  it("returns the same response for an unknown address and sends nothing", async () => {
    const before = devOutbox().length;
    expect(await requestPasswordReset(ctx.db, uniqueEmail())).toEqual({ ok: true });
    expect(devOutbox().length).toBe(before);
  });

  it("issues a single-use reset that replaces the password and signs out every session", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    const { token: sessionToken } = await createSession(ctx.db, user.id);

    expect(await requestPasswordReset(ctx.db, email)).toEqual({ ok: true });
    const resetToken = tokenFromLatestEmail();
    expect(await resetPassword(ctx.db, resetToken, NEW_PASSWORD)).toEqual({ ok: true });

    expect(await authenticate(ctx.db, { email, password: GOOD_PASSWORD })).toEqual({ ok: false, reason: "invalid_credentials" });
    expect(await authenticate(ctx.db, { email, password: NEW_PASSWORD })).toMatchObject({ ok: true });
    expect(await resolveSession(ctx.db, sessionToken)).toBeNull();
    expect(await resetPassword(ctx.db, resetToken, "yet another passphrase")).toEqual({ ok: false, reason: "invalid_or_expired" });
  });

  it("keeps the reset token valid when the new password is too weak", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    await requestPasswordReset(ctx.db, email);
    const token = tokenFromLatestEmail();
    expect(await resetPassword(ctx.db, token, "short")).toEqual({ ok: false, reason: "weak_password" });
    expect(await resetPassword(ctx.db, token, NEW_PASSWORD)).toEqual({ ok: true });
  });

  it("invalidates an older reset link when a newer one is requested", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    await requestPasswordReset(ctx.db, email);
    const first = tokenFromLatestEmail();
    await requestPasswordReset(ctx.db, email);
    const second = tokenFromLatestEmail();
    expect(await resetPassword(ctx.db, first, NEW_PASSWORD)).toEqual({ ok: false, reason: "invalid_or_expired" });
    expect(await resetPassword(ctx.db, second, NEW_PASSWORD)).toEqual({ ok: true });
  });
});

describe("account deletion", () => {
  it("removes email-keyed rate-limit rows and newsletter entries with the account", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    await ctx.db.insert(s.newsletterSubscribers).values({ email, status: "subscribed" });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    expect(await deleteUserAccount(ctx.db, { userId: user.id, password: GOOD_PASSWORD })).toEqual({ ok: true });
    const left = await ctx.db.execute<{ n: number }>(
      sql`select (select count(*) from rate_limit_buckets where key in (${`register:${email}`}, ${`signin:${email}`}, ${`reset:${email}`}))::int as n,
                 (select count(*) from newsletter_subscribers where lower(email) = ${email})::int as n2`,
    );
    expect(left.rows[0]).toEqual({ n: 0, n2: 0 });
  });

  it("limits password guesses for deletion, so a stolen session cannot test passwords without limit", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    for (let i = 0; i < 5; i++) {
      expect(await deleteUserAccount(ctx.db, { userId: user.id, password: "wrong password here" })).toEqual({ ok: false, reason: "invalid_password" });
    }
    expect(await deleteUserAccount(ctx.db, { userId: user.id, password: GOOD_PASSWORD })).toEqual({ ok: false, reason: "rate_limited" });
    expect(await ctx.db.select().from(s.users).where(eq(s.users.id, user.id))).toHaveLength(1);
  });

  it("refuses deletion with the wrong password and keeps the account", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    expect(await deleteUserAccount(ctx.db, { userId: user.id, password: "wrong password here" })).toEqual({ ok: false, reason: "invalid_password" });
    expect(await ctx.db.select().from(s.users).where(eq(s.users.id, user.id))).toHaveLength(1);
  });

  it("deletes the account with the right password and removes its profile and preferences", async () => {
    const email = uniqueEmail();
    await registerUser(ctx.db, { email, password: GOOD_PASSWORD });
    const [user] = await ctx.db.select().from(s.users).where(eq(s.users.email, email));
    expect(await deleteUserAccount(ctx.db, { userId: user.id, password: GOOD_PASSWORD })).toEqual({ ok: true });
    const counts = await ctx.db.execute<{ profiles: number; prefs: number }>(
      sql`select (select count(*) from profiles where user_id = ${user.id})::int as profiles,
                 (select count(*) from user_preferences where user_id = ${user.id})::int as prefs`,
    );
    expect(counts.rows[0]).toEqual({ profiles: 0, prefs: 0 });
  });
});

describe("per-client limits (behind a trusted proxy)", () => {
  it("limits sign-in attempts from one client address across different email addresses", async () => {
    const ip = "client-key-test-1";
    const outcomes: string[] = [];
    for (let i = 0; i < 52; i++) {
      const r = await authenticate(ctx.db, { email: `spray-${i}-${Date.now()}@example.com`, password: "x".repeat(12) }, { clientKey: ip });
      outcomes.push(r.ok ? "ok" : r.reason);
    }
    expect(outcomes.filter((o) => o === "rate_limited").length).toBeGreaterThan(0);
    expect(outcomes.slice(0, 50).includes("rate_limited")).toBe(false);
  });

  it("limits registrations from one client address", async () => {
    const ip = "client-key-test-2";
    let limited = 0;
    for (let i = 0; i < 22; i++) {
      const r = await registerUser(ctx.db, { email: `flood-${i}-${Date.now()}@example.com`, password: "a long test passphrase" }, { clientKey: ip });
      if (!r.ok && r.reason === "rate_limited") limited++;
    }
    expect(limited).toBeGreaterThan(0);
  });
});
