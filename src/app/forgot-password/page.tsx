import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { requestResetAction } from "@/app/actions/auth";
import { INPUT, LABEL } from "@/components/auth/styles";

export const metadata: Metadata = buildMetadata({
  title: "Forgot your password",
  description: "Request a link to reset your password.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return (
    <Container className="max-w-xl py-12 sm:py-16">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Reset your password</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-700">
        Enter your email address. If an account exists, we send a link that expires in one hour. The response is the same
        either way.
      </p>
      <div className="mt-8 rounded-lg border border-ivory-300 bg-white p-6 sm:p-8">
        <StateForm action={requestResetAction} label="Request reset link" submitLabel="Send reset link" pendingLabel="Sending">
          <div>
            <label htmlFor="email" className={LABEL}>Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className={INPUT} />
          </div>
        </StateForm>
      </div>
    </Container>
  );
}
