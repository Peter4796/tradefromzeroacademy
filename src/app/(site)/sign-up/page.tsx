import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { signUpAction } from "@/app/actions/auth";
import { INPUT, LABEL, HINT } from "@/components/auth/styles";
import {
  registrationOpen,
  REGISTRATION_CLOSED_MESSAGE,
} from "@/lib/auth/registration-policy";

export const metadata: Metadata = buildMetadata({
  title: "Create an account",
  description:
    "Create a Trading From Zero Academy account to keep your journal, accounts and learning progress.",
  path: "/sign-up",
  noIndex: true,
});

export default function SignUpPage() {
  return (
    <Container className="max-w-xl py-12 sm:py-16">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">
        Create an account
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-700">
        The journal, your accounts and your progress are kept in your account.
        Accounts are free. You confirm your email address before you use the
        workspace. Nothing you record is shared with other users.
      </p>
      {!registrationOpen() ? (
        <div className="mt-8 rounded-lg border border-ivory-300 bg-white p-6 sm:p-8">
          <p className="text-base text-slate-700">
            {REGISTRATION_CLOSED_MESSAGE}
          </p>
          <p className="mt-6 text-sm text-slate-600">
            <Link
              href="/sign-in"
              className="font-medium text-navy-950 underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-lg border border-ivory-300 bg-white p-6 sm:p-8">
          <StateForm
            action={signUpAction}
            label="Create account"
            submitLabel="Create account"
            pendingLabel="Creating account"
          >
            <div>
              <label htmlFor="email" className={LABEL}>
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                className={INPUT}
                aria-describedby="email-hint"
              />
              <p id="email-hint" className={HINT}>
                We will send a link to confirm this address.
              </p>
            </div>
            <div>
              <label htmlFor="password" className={LABEL}>
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={256}
                className={INPUT}
                aria-describedby="password-hint"
              />
              <p id="password-hint" className={HINT}>
                At least 12 characters. A long passphrase works well.
              </p>
            </div>
          </StateForm>
          <p className="mt-6 text-sm text-slate-600">
            Already registered?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-navy-950 underline underline-offset-4"
            >
              Sign in
            </Link>
            .
          </p>
        </div>
      )}
      <p className="mt-6 text-sm text-slate-600">
        This is an educational service. It is not personal financial advice.
        Read the{" "}
        <Link href="/risk-disclosure" className="underline underline-offset-4">
          risk disclosure
        </Link>
        .
      </p>
    </Container>
  );
}
