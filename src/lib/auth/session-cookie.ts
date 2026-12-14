import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { SITE } from "@/lib/site-config";
import { resolveSession, type SessionUser } from "./service";

/**
 * Session cookie handling. The cookie is HttpOnly, so scripts cannot read it. It is marked Secure only when the
 * site is served over HTTPS, so that a local production build on http://localhost still receives it.
 */
export const SESSION_COOKIE = "tfz_session";

const secure = SITE.url.startsWith("https://");

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set({ name: SESSION_COOKIE, value: token, httpOnly: true, secure, sameSite: "lax", path: "/", expires: expiresAt });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set({ name: SESSION_COOKIE, value: "", httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function readSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}

/** For server components and actions. Returns the user or null. Never trusts a user id from the request. */
export async function currentUser(): Promise<SessionUser | null> {
  const db = await getDb();
  return resolveSession(db, await readSessionToken());
}

/**
 * Guard for the authenticated workspace. Redirects to sign-in when there is no valid session, and to the
 * verification notice when the email address has not been confirmed.
 */
export async function requireVerifiedUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=/dashboard");
  if (!user.emailVerified) redirect("/verify-email");
  return user;
}
