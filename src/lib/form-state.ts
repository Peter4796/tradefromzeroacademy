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
  // An allow-list of path characters. Browsers strip tabs and newlines from URLs, so a value such as "/\t/host"
  // would become "//host" after the redirect. Rejecting everything outside the allow-list closes that route.
  if (!/^\/(?!\/)[A-Za-z0-9\-._~/?=&%#]*$/.test(raw)) return fallback;
  return raw;
}
