/**
 * Outgoing email abstraction. No email is sent by this code. In development and tests, messages are held in an
 * in-memory outbox. In production, sending requires a configured provider, which is not connected in P3.
 * Until it is, the production sender refuses, and callers report that verification email is unavailable.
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

// Shared through globalThis: Next can bundle this module separately for server actions and route handlers,
// and each copy would otherwise keep its own empty outbox.
const globalForOutbox = globalThis as typeof globalThis & { __tfzDevOutbox?: OutgoingEmail[] };
const outbox: OutgoingEmail[] = (globalForOutbox.__tfzDevOutbox ??= []);

const devSender: EmailSender = {
  async send(message) {
    outbox.push(message);
  },
};

const unconfiguredSender: EmailSender = {
  async send() {
    throw new EmailNotConfiguredError();
  },
};

let sender: EmailSender = process.env.APP_ENV === "production" ? unconfiguredSender : devSender;

export function setEmailSender(next: EmailSender) {
  sender = next;
}

export function resetEmailSenderForTests() {
  sender = devSender;
  outbox.length = 0;
}

export async function sendEmail(message: OutgoingEmail): Promise<void> {
  await sender.send(message);
}

/** Read-only view of development and test messages. Empty when a real sender is configured. */
export function devOutbox(): readonly OutgoingEmail[] {
  return outbox;
}
