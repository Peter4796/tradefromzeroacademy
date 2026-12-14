"use client";

import { useActionState, type ReactNode } from "react";
import { IDLE, type FormState } from "@/lib/form-state";
import { buttonVariants } from "@/components/ui/button";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/**
 * A form bound to a server action. Errors are announced through a live region. Field messages are listed
 * under the form, so every error is readable without relying on colour. The submit button is disabled while the
 * request is pending, which prevents accidental double submission.
 */
export function StateForm({
  action,
  submitLabel,
  pendingLabel,
  children,
  label,
}: {
  action: Action;
  submitLabel: string;
  pendingLabel: string;
  children: ReactNode;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const fieldErrors = state.fieldErrors ? Object.values(state.fieldErrors).filter(Boolean) : [];
  return (
    <form action={formAction} aria-label={label} className="space-y-5" noValidate>
      {children}
      <div role="status" aria-live="polite" className="min-h-[1.25rem] text-sm">
        {state.status === "ok" && state.message ? <p className="text-positive">{state.message}</p> : null}
      </div>
      {state.status === "error" && (state.message || fieldErrors.length > 0) ? (
        <div role="alert" className="rounded-md border border-negative/30 bg-negative/5 p-3 text-sm text-negative">
          {state.message ? <p>{state.message}</p> : null}
          {fieldErrors.length > 1 ? (
            <ul className="mt-1 list-disc pl-5">
              {fieldErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <button type="submit" disabled={pending} className={buttonVariants({ className: "w-full sm:w-auto" })}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
