import { afterEach, describe, expect, it, vi } from "vitest";
import { readEmailConfig } from "./email-config";
import { EmailDeliveryError, EmailNotConfiguredError, RESEND_ENDPOINT, devOutbox, resendSender, resetEmailSenderForTests, sendEmail } from "./email";

const MESSAGE = { to: "reader@example.com", subject: "Confirm", text: "Link: https://example.com/verify-email?token=abc" };

afterEach(() => {
  resetEmailSenderForTests();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("email configuration", () => {
  it("defaults to the outbox outside production, so development and test never send mail", () => {
    expect(readEmailConfig({ APP_ENV: "development", RESEND_API_KEY: "re_test_key", EMAIL_FROM: "Team <team@example.com>" }).delivery).toBe("outbox");
    expect(readEmailConfig({ APP_ENV: "test" }).delivery).toBe("outbox");
  });
  it("defaults to Resend in production", () => {
    expect(readEmailConfig({ APP_ENV: "production" }).delivery).toBe("resend");
  });
  it("fails closed in production when EMAIL_FROM is malformed", () => {
    const config = readEmailConfig({ APP_ENV: "production", RESEND_API_KEY: "re_k", EMAIL_FROM: "not an address" });
    expect(config.delivery).toBe("resend");
    expect(config.from).toBeUndefined();
  });
});

describe("delivery", () => {
  it("keeps messages in the outbox in test runs", async () => {
    vi.stubEnv("APP_ENV", "test");
    await sendEmail(MESSAGE);
    expect(devOutbox()).toEqual([MESSAGE]);
  });

  it("refuses to send in production without a Resend key and sender address", async () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    await expect(sendEmail(MESSAGE)).rejects.toBeInstanceOf(EmailNotConfiguredError);
    expect(devOutbox()).toHaveLength(0);
  });
});

describe("Resend sender", () => {
  it("posts the message to the Resend endpoint with a bearer key and the sender address", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    const sender = resendSender("re_test_key", "Trading From Zero <team@example.com>", fetchMock as unknown as typeof fetch);
    await sender.send(MESSAGE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(RESEND_ENDPOINT);
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(String(init.body))).toEqual({
      from: "Trading From Zero <team@example.com>",
      to: ["reader@example.com"],
      subject: "Confirm",
      text: MESSAGE.text,
    });
  });

  it("reports a rejected message without exposing the key or the recipient", async () => {
    const fetchMock = vi.fn(async () => new Response("denied", { status: 403 }));
    const sender = resendSender("re_secret_value", "team@example.com", fetchMock as unknown as typeof fetch);
    const error = await sender.send(MESSAGE).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmailDeliveryError);
    expect((error as EmailDeliveryError).status).toBe(403);
    expect(String((error as Error).message)).not.toContain("re_secret_value");
    expect(String((error as Error).message)).not.toContain("reader@example.com");
  });
});
