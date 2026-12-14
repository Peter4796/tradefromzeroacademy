import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { Container } from "@/components/layout/container";
import { StateForm } from "@/components/auth/state-form";
import { resetPasswordAction } from "@/app/actions/auth";
import { HINT, INPUT, LABEL } from "@/components/auth/styles";

export const metadata: Metadata = buildMetadata({
  title: "Choose a new password",
  description: "Choose a new password for your account.",
  path: "/reset-password",
  noIndex: true,
});

type SearchParams = Promise<{ token?: string }>;

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return (
    <Container className="max-w-xl py-12 sm:py-16">
      <h1 className="font-serif text-3xl text-navy-950 sm:text-4xl">Choose a new password</h1>
      {!token ? (
        <p role="alert" className="mt-4 rounded-md border border-negative/30 bg-negative/5 p-3 text-sm text-negative">
          This link is incomplete. Request a new reset link.
        </p>
      ) : (
        <div className="mt-8 rounded-lg border border-ivory-300 bg-white p-6 sm:p-8">
          <StateForm action={resetPasswordAction} label="Choose a new password" submitLabel="Change password" pendingLabel="Changing password">
            <input type="hidden" name="token" value={token} />
            <div>
              <label htmlFor="password" className={LABEL}>New password</label>
              <input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={256} className={INPUT} aria-describedby="password-hint" />
              <p id="password-hint" className={HINT}>At least 12 characters. Changing it signs out every other session.</p>
            </div>
          </StateForm>
        </div>
      )}
    </Container>
  );
}
