import { z } from "zod";

/**
 * Email delivery settings, read when a message is sent. Secrets stay on the server.
 * EMAIL_DELIVERY: "outbox" (in-memory, never sent) or "resend". Default: resend in production, outbox otherwise.
 */
const schema = z.object({
  APP_ENV: z.enum(["development", "test", "production"]).default("development"),
  EMAIL_DELIVERY: z.enum(["outbox", "resend"]).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z
    .string()
    .regex(/^(?:[^<>]+ <)?[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>?$/, "EMAIL_FROM must be an address, optionally with a name")
    .optional(),
});

export type EmailConfig = {
  delivery: "outbox" | "resend";
  resendApiKey?: string;
  from?: string;
};

export function readEmailConfig(raw: Record<string, string | undefined> = process.env): EmailConfig {
  const parsed = schema.safeParse(raw);
  // An invalid value leaves the provider unconfigured, so production fails closed. The value is never echoed.
  if (!parsed.success) {
    const delivery = raw.EMAIL_DELIVERY ?? (raw.APP_ENV === "production" ? "resend" : "outbox");
    return { delivery: delivery === "outbox" ? "outbox" : "resend" };
  }
  const env = parsed.data;
  const delivery = env.EMAIL_DELIVERY ?? (env.APP_ENV === "production" ? "resend" : "outbox");
  return { delivery, resendApiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM };
}
