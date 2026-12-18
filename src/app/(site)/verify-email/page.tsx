import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { confirmEmailAction, resendVerificationAction, signOutAction } from "@/app/actions/auth";
import { currentUser } from "@/lib/auth/session-cookie";
import { databaseConfigured, ACCOUNTS_UNAVAILABLE_MESSAGE } from "@/lib/db-status";

export const metadata: Metadata = buildMetadata({
  title: "Confirm your email",
  description: "Confirm your email address to use your workspace.",
  path: "/verify-email",
  noIndex: true,
});

type SearchParams = Promise<{ token?: string; status?: string }>;

export default async function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  if (!databaseConfigured()) {
    return (
      <Container className="max-w-xl py-12 sm:py-16">
        <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Confirm your email</h1>
        <p className="mt-4 text-base leading-relaxed text-slate-700">{ACCOUNTS_UNAVAILABLE_MESSAGE}</p>
      </Container>
    );
  }
  const { token, status } = await searchParams;
  const user = await currentUser();
  return (
    <Container className="max-w-xl py-12 sm:py-16">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Confirm your email</h1>

      {status === "invalid" ? (
        <p role="alert" className="mt-4 rounded-md border border-negative/30 bg-negative/5 p-3 text-sm text-negative">
          This confirmation link has expired or was already used. Request a new one below, or sign in to resend it.
        </p>
      ) : null}

      {token ? (
        <div className="mt-6 rounded-lg border border-ivory-300 bg-white p-6">
          <p className="text-base text-slate-700">Confirm this address to activate your workspace.</p>
          <form action={confirmEmailAction} className="mt-5">
            <input type="hidden" name="token" value={token} />
            <button type="submit" className="rounded-md bg-navy-950 px-5 py-2.5 font-medium text-ivory-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">
              Confirm my email address
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-6 rounded-lg border border-ivory-300 bg-white p-6 text-base leading-relaxed text-slate-700">
          <p>
            Your workspace opens after you confirm your email address. Use the link in the confirmation email. It expires
            after 24 hours.
          </p>
          {user && !user.emailVerified ? (
            <div className="mt-6">
              <StateForm action={resendVerificationAction} label="Resend confirmation" submitLabel="Send a new link" pendingLabel="Sending">
                <p className="text-sm text-slate-600">Signed in as {user.email}. Earlier links stop working when you request a new one.</p>
              </StateForm>
            </div>
          ) : null}
          {!user ? (
            <p className="mt-6 text-sm text-slate-600">
              <Link href="/sign-in" className="font-medium text-navy-950 underline underline-offset-4">Sign in</Link> to request a new confirmation link.
            </p>
          ) : null}
        </div>
      )}

      {user ? (
        <form action={signOutAction} className="mt-8">
          <button type="submit" className="text-sm font-medium text-navy-950 underline underline-offset-4">Sign out</button>
        </form>
      ) : null}
    </Container>
  );
}
