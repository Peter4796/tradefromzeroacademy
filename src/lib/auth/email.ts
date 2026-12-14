import { readEmailConfig } from "./email-config";

/**
 * Outgoing email. Two delivery modes:
 * - outbox: messages are held in memory and never leave the process. The default in development and test.
 * - resend: messages are sent through Resend's HTTP API. The default in production, and only when both
 *   RESEND_API_KEY and EMAIL_FROM are set. Otherwise the send fails with EmailNotConfiguredError.
 * A development or test run never sends mail unless EMAIL_DELIVERY=resend is set explicitly.
 */
export type OutgoingEmail = { to: string; subject: string; text: string };

export interface EmailSender {
  send(message: OutgoingEmail): Promise<void>;
}

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("Email delivery is not configured");
    this.name = "EmailNotConfiguredError";
  }
}

/** Raised when the provider rejects a message. The message never contains the API key or the recipient. */
export class EmailDeliveryError extends Error {
  constructor(public readonly status: number) {
    super(`Email provider rejected the message (HTTP ${status})`);
    this.name = "EmailDeliveryError";
  }
}

// Shared through globalThis: Next can bundle this module separately for server actions and route handlers,
// and each copy would otherwise keep its own empty outbox.
const globalForOutbox = globalThis as typeof globalThis & { __tfzDevOutbox?: OutgoingEmail[] };
const outbox: OutgoingEmail[] = (globalForOutbox.__tfzDevOutbox ??= []);

const outboxSender: EmailSender = {
  async send(message) {
    outbox.push(message);
  },
};

const unconfiguredSender: EmailSender = {
  async send() {
    throw new EmailNotConfiguredError();
  },
};

export const RESEND_ENDPOINT = "https://api.resend.com/emails";

/** Resend HTTP sender. Uses fetch directly, so no SDK dependency is added. */
export function resendSender(apiKey: string, from: string, fetchImpl: typeof fetch = fetch): EmailSender {
  return {
    async send(message) {
      const res = await fetchImpl(RESEND_ENDPOINT, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new EmailDeliveryError(res.status);
    },
  };
}

let override: EmailSender | null = null;

function activeSender(): EmailSender {
  if (override) return override;
  const config = readEmailConfig();
  if (config.delivery === "outbox") return outboxSender;
  if (!config.resendApiKey || !config.from) return unconfiguredSender;
  return resendSender(config.resendApiKey, config.from);
}

export function setEmailSender(next: EmailSender) {
  override = next;
}

export function resetEmailSenderForTests() {
  override = null;
  outbox.length = 0;
}

export async function sendEmail(message: OutgoingEmail): Promise<void> {
  await activeSender().send(message);
}

/** Read-only view of outbox messages. Empty when messages are delivered through a provider. */
export function devOutbox(): readonly OutgoingEmail[] {
  return outbox;
}
