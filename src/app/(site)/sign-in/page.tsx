import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { signInAction } from "@/app/actions/auth";
import { INPUT, LABEL } from "@/components/auth/styles";
import { safeNextPath } from "@/lib/form-state";
import { databaseConfigured, ACCOUNTS_UNAVAILABLE_MESSAGE } from "@/lib/db-status";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description: "Sign in to your Trading From Zero Academy account.",
  path: "/sign-in",
  noIndex: true,
});

type SearchParams = Promise<{ next?: string; verified?: string }>;

export default async function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNextPath(params.next ?? null);
  if (!databaseConfigured()) {
    return (
      <Container className="max-w-xl py-12 sm:py-16">
        <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Sign in</h1>
        <p className="mt-4 text-base leading-relaxed text-slate-700">{ACCOUNTS_UNAVAILABLE_MESSAGE}</p>
      </Container>
    );
  }
  return (
    <Container className="max-w-xl py-12 sm:py-16">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Sign in</h1>
      {params.verified === "1" ? (
        <p role="status" className="mt-4 rounded-md border border-positive/30 bg-positive/5 p-3 text-sm text-navy-950">
          Your email address is confirmed. Sign in to continue.
        </p>
      ) : null}
      <div className="mt-8 rounded-lg border border-ivory-300 bg-white p-6 sm:p-8">
        <StateForm action={signInAction} label="Sign in" submitLabel="Sign in" pendingLabel="Signing in">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="email" className={LABEL}>Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className={INPUT} />
          </div>
          <div>
            <label htmlFor="password" className={LABEL}>Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={256} className={INPUT} />
          </div>
        </StateForm>
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
          <Link href="/forgot-password" className="font-medium text-navy-950 underline underline-offset-4">Forgot your password?</Link>
          <Link href="/sign-up" className="font-medium text-navy-950 underline underline-offset-4">Create an account</Link>
        </p>
      </div>
    </Container>
  );
}
