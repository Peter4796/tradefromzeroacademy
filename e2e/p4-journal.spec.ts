import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * P4 journal: quick log, duplicate protection, validation, edit, confirmed delete, screenshots, cross-user denial,
 * CSV export and import preview, calendar, and accessibility scans. Runs against the test server (APP_ENV=test).
 *
 * Timing: the quick-log timing below is AUTOMATED (scripted input, no human). It is not a usability measurement.
 */

const PASSWORD = "a long test passphrase";
const ONE_BY_ONE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

function uniqueEmail(tag: string) {
  return `e2e-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
}

async function tokenFor(request: APIRequestContext, to: string, marker: RegExp): Promise<string> {
  const res = await request.get("/api/test/outbox");
  expect(res.status()).toBe(200);
  const mail = (await res.json()) as { to: string; text: string }[];
  const latest = [...mail].reverse().find((m) => m.to === to && marker.test(m.text));
  if (!latest) throw new Error(`no matching email for ${to}`);
  const match = latest.text.match(/token=([A-Za-z0-9_-]+)/);
  if (!match) throw new Error("no token in email");
  return match[1];
}

async function registerAndSignIn(page: Page, request: APIRequestContext, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("Check your inbox");
  const token = await tokenFor(request, email, /verify|Confirm/);
  await page.goto(`/verify-email?token=${token}`);
  await page.getByRole("button", { name: "Confirm my email address" }).click();
  await expect(page).toHaveURL(/\/sign-in\?verified=1/);
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function addAccount(page: Page, name: string) {
  await page.goto("/dashboard/accounts");
  await page.getByLabel("Account name").fill(name);
  await page.getByLabel("Starting balance").fill("5000");
  await page.getByLabel("Opened on").fill("2026-12-01");
  await page.getByRole("button", { name: "Add account" }).click();
  await expect(page.getByRole("status").filter({ hasText: /created/ })).toContainText("created");
}

async function quickLog(page: Page, instrument: string, pnl: string, closed?: string) {
  await page.goto("/dashboard/journal");
  await page.getByLabel("Instrument").fill(instrument);
  await page.getByLabel("Buy (long)").check();
  if (closed) await page.getByLabel("Closed on").fill(closed);
  await page.getByLabel("Net P&L (account currency)").fill(pnl);
}

test.describe("journal: quick log", () => {
  test("logs a trade, shows it in history, and remembers the account and instrument", async ({ page, request }, testInfo) => {
    const email = uniqueEmail("log");
    await registerAndSignIn(page, request, email);
    await addAccount(page, "Main account");

    await quickLog(page, "xauusd", "125.50", "2026-12-14T10:30");
    const start = Date.now();
    await page.getByRole("button", { name: "Save trade" }).click();
    await expect(page.getByRole("status")).toContainText("Trade saved.");
    // AUTOMATED timing of the scripted submit only. Not a human usability measurement.
    testInfo.annotations.push({ type: "automated-timing-ms", description: String(Date.now() - start) });

    // Remembered for the next entry: the instrument stays filled in after save.
    await expect(page.getByLabel("Instrument")).toHaveValue("xauusd");
    await page.goto("/dashboard/trades");
    // The table shows on wide screens and cards on small ones; check the visible content in either layout.
    await expect(page.getByRole("main").getByText("XAUUSD", { exact: false }).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByRole("main").getByText("125.5", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  });

  test("repeated clicks on save create one trade", async ({ page, request }) => {
    const email = uniqueEmail("dup");
    await registerAndSignIn(page, request, email);
    await addAccount(page, "Dup account");
    await quickLog(page, "EURUSD", "10");
    const save = page.getByRole("button", { name: "Save trade" });
    await save.dblclick();
    await expect(page.getByRole("status")).toContainText("Trade saved.");
    await page.goto("/dashboard/trades");
    await expect(page.getByText("1 trade", { exact: true })).toBeVisible();
  });

  test("validation names the field and saves nothing", async ({ page, request }) => {
    const email = uniqueEmail("val");
    await registerAndSignIn(page, request, email);
    await addAccount(page, "Val account");
    await page.goto("/dashboard/journal");
    await page.getByLabel("Instrument").fill("EURUSD");
    await page.getByLabel("Net P&L (account currency)").fill("ten dollars");
    await page.getByRole("button", { name: "Save trade" }).click();
    await expect(page.locator("#netPnl-error")).toBeVisible();
    await page.goto("/dashboard/trades");
    await expect(page.getByText("No trades yet", { exact: false }).or(page.getByText("No trades match", { exact: false }))).toBeVisible();
  });
});

test.describe("journal: edit, delete and screenshots", () => {
  test("edits a trade, adds and removes a screenshot, then deletes it after confirmation", async ({ page, request }) => {
    const email = uniqueEmail("edit");
    await registerAndSignIn(page, request, email);
    await addAccount(page, "Edit account");
    await quickLog(page, "GBPUSD", "40");
    await page.getByRole("button", { name: "Save trade" }).click();
    await expect(page.getByRole("status")).toContainText("Trade saved.");

    await page.goto("/dashboard/trades");
    await page.getByRole("link", { name: /Open trade in GBPUSD/ }).click({ timeout: 10_000 });
    await page.getByLabel("Net P&L (account currency)").fill("55");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").filter({ hasText: /Changes saved/ })).toBeVisible();

    await page.locator("#shot-file").setInputFiles({ name: "chart.png", mimeType: "image/png", buffer: ONE_BY_ONE_PNG });
    await page.getByRole("button", { name: "Add screenshot" }).click();
    await expect(page.getByRole("img", { name: /chart: chart\.png/ })).toBeVisible();
    await page.getByRole("button", { name: /Remove screenshot chart\.png/ }).click();
    await expect(page.getByRole("img", { name: /chart: chart\.png/ })).toHaveCount(0);

    await page.getByLabel(/I understand this permanently deletes/).check();
    await page.getByRole("button", { name: "Delete trade" }).click();
    await expect(page).toHaveURL(/\/dashboard\/trades\?deleted=1/);
    await expect(page.getByRole("link", { name: /Open trade in GBPUSD/ })).toHaveCount(0);
  });

  test("another user cannot read a screenshot, upload to, or delete a trade of mine", async ({ page, request, browser }) => {
    const owner = uniqueEmail("own");
    await registerAndSignIn(page, request, owner);
    await addAccount(page, "Owner account");
    await quickLog(page, "NZDUSD", "7");
    await page.getByRole("button", { name: "Save trade" }).click();
    await expect(page.getByRole("status")).toContainText("Trade saved.");
    await page.goto("/dashboard/trades");
    const href = await page.getByRole("link", { name: /Open trade in NZDUSD/ }).getAttribute("href");
    const tradeId = href!.split("/").pop()!;
    const upload = await page.request.post(`/api/journal/trades/${tradeId}/attachments`, {
      headers: { Origin: new URL(page.url()).origin },
      multipart: { file: { name: "chart.png", mimeType: "image/png", buffer: ONE_BY_ONE_PNG }, kind: "before" },
    });
    expect(upload.status()).toBe(201);
    const { attachment } = (await upload.json()) as { attachment: { id: string } };

    const other = await browser.newContext();
    const otherPage = await other.newPage();
    const stranger = uniqueEmail("stranger");
    await registerAndSignIn(otherPage, otherPage.request, stranger);
    const read = await otherPage.request.get(`/api/journal/attachments/${attachment.id}`);
    expect(read.status()).toBe(404);
    const intrude = await otherPage.request.post(`/api/journal/trades/${tradeId}/attachments`, {
      headers: { Origin: new URL(otherPage.url()).origin },
      multipart: { file: { name: "x.png", mimeType: "image/png", buffer: ONE_BY_ONE_PNG }, kind: "after" },
    });
    expect(intrude.status()).toBe(404);
    const del = await otherPage.request.delete(`/api/journal/attachments/${attachment.id}`, { headers: { Origin: new URL(otherPage.url()).origin } });
    expect(del.status()).toBe(404);
    await otherPage.goto(`/dashboard/trades/${tradeId}`);
    await expect(otherPage.getByText(/not found|could not be found|404/i).first()).toBeVisible();
    await other.close();

    // The owner still has the screenshot.
    const own = await page.request.get(`/api/journal/attachments/${attachment.id}`);
    expect(own.status()).toBe(200);
    expect(own.headers()["content-type"]).toBe("image/png");
    expect(own.headers()["cache-control"]).toContain("no-store");
    expect(own.headers()["x-content-type-options"]).toBe("nosniff");
  });
});

test.describe("journal: export, import, calendar and accessibility", () => {
  test("exports CSV, previews an import without saving, and shows the trade on the calendar", async ({ page, request }) => {
    const email = uniqueEmail("io");
    await registerAndSignIn(page, request, email);
    await addAccount(page, "IO account");
    await quickLog(page, "AUDUSD", "-12.25", "2026-12-10T09:00");
    await page.getByRole("button", { name: "Save trade" }).click();
    await expect(page.getByRole("status")).toContainText("Trade saved.");

    const exported = await page.request.get("/api/journal/export");
    expect(exported.status()).toBe(200);
    expect(exported.headers()["content-disposition"]).toContain("attachment");
    const csv = await exported.text();
    expect(csv.replace(/^﻿/, "").split("\n")[0]).toContain("trade_id");
    expect(csv).toContain("AUDUSD");

    const before = await page.request.get("/api/journal/export");
    const preview = await page.request.post("/api/journal/import", {
      headers: { Origin: new URL(page.url()).origin },
      multipart: {
        file: { name: "broker.csv", mimeType: "text/csv", buffer: Buffer.from("Symbol,Side,Closed,Net\nNZDUSD,buy,2026-12-11 10:00,20\nNZDUSD,sell,not a date,5\n") },
        accountId: await accountIdFor(page),
        mode: "preview",
        mapping: JSON.stringify({ instrument: 0, side: 1, closedAt: 2, netPnl: 3 }),
      },
    });
    expect(preview.status()).toBe(200);
    const body = (await preview.json()) as { counts: { valid: number; error: number } };
    expect(body.counts).toMatchObject({ valid: 1, error: 1 });
    const after = await page.request.get("/api/journal/export");
    expect(await after.text()).toBe(await before.text());

    await page.goto("/dashboard/calendar");
    await expect(page.getByRole("heading", { name: "Trading calendar" })).toBeVisible();
    await expect(page.getByRole("link", { name: /2026-12-10/ })).toBeVisible();
  });

  test("journal pages have no WCAG 2.1 AA violations on desktop", async ({ page, request }) => {
    const email = uniqueEmail("a11y");
    await registerAndSignIn(page, request, email);
    await addAccount(page, "A11y account");
    for (const path of ["/dashboard/journal", "/dashboard/trades", "/dashboard/calendar", "/dashboard/analytics", "/dashboard/strategies", "/dashboard/reviews", "/dashboard/trades/import"]) {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(results.violations, `${path}: ${results.violations.map((v) => v.id).join(", ")}`).toEqual([]);
    }
  });
});

async function accountIdFor(page: Page): Promise<string> {
  await page.goto("/dashboard/journal");
  const value = await page.getByLabel("Trading account").inputValue();
  return value;
}

