/** Shape returned by server actions to forms. Messages are plain, specific and never reveal account existence. */
export type FormState = {
  status: "idle" | "error" | "ok";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const IDLE: FormState = { status: "idle" };

export function fail(message: string, fieldErrors?: Record<string, string>): FormState {
  return { status: "error", message, fieldErrors };
}

export function succeed(message: string): FormState {
  return { status: "ok", message };
}

/** Only same-site relative paths. Prevents open redirects after sign-in. */
export function safeNextPath(raw: FormDataEntryValue | null, fallback = "/dashboard"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  return raw;
}
