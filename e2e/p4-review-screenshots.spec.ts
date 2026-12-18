import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import path from "node:path";

/**
 * Captures the P4 journal pages for the founder review. The account holds SYNTHETIC TEST TRADES created by this test,
 * not a real user's results. Output goes to P4_SCREENSHOT_DIR (outside the repository).
 */
const PASSWORD = "a long test passphrase";
const OUT = process.env.P4_SCREENSHOT_DIR ?? path.join(process.cwd(), ".local", "p4-screens");
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

async function tokenFor(request: APIRequestContext, to: string): Promise<string> {
  const res = await request.get("/api/test/outbox");
  const mail = (await res.json()) as { to: string; text: string }[];
  const latest = [...mail].reverse().find((m) => m.to === to && /verify|Confirm/.test(m.text));
  return latest!.text.match(/token=([A-Za-z0-9_-]+)/)![1];
}

async function signUpAndIn(page: Page, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("Check your inbox");
  const token = await tokenFor(page.request, email);
  await page.goto(`/verify-email?token=${token}`);
  await page.getByRole("button", { name: "Confirm my email address" }).click();
  await expect(page).toHaveURL(/\/sign-in\?verified=1/);
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function logTrade(page: Page, instrument: string, pnl: string, closed: string, side: "Buy (long)" | "Sell (short)" = "Buy (long)") {
  await page.goto("/dashboard/journal");
  await page.getByLabel("Instrument").fill(instrument);
  // Click the visible label, as a person would. The radio itself is visually hidden.
  await page.getByText(side, { exact: true }).click();
  await page.getByLabel("Closed on").fill(closed);
  await page.getByLabel("Net P&L (account currency)").fill(pnl);
  await page.getByRole("button", { name: "Save trade" }).click();
  await expect(page.getByRole("status")).toContainText("Trade saved.");
}

test("capture journal pages with synthetic test trades", async ({ page, browserName }, testInfo) => {
  test.setTimeout(180_000);
  const tag = testInfo.project.name;
  const email = `review-${tag}-${Date.now()}@example.com`;
  await signUpAndIn(page, email);
  await page.goto("/dashboard/accounts");
  await page.getByLabel("Account name").fill("Synthetic test account");
  await page.getByLabel("Starting balance").fill("5000");
  await page.getByLabel("Opened on").fill("2026-12-01");
  await page.getByRole("button", { name: "Add account" }).click();
  await expect(page.getByRole("status").filter({ hasText: /created/ })).toContainText("created");

  await page.goto("/dashboard/strategies");
  await page.getByLabel("Name").fill("Breakout retest");
  await page.getByLabel("Rules (optional)").fill("Enter on retest of the broken level with a stop beyond it.");
  await page.getByRole("button", { name: "Add strategy" }).click();
  await expect(page.getByRole("status").filter({ hasText: /added/ })).toContainText("added");

  await logTrade(page, "XAUUSD", "125.50", "2026-12-10T10:30");
  await logTrade(page, "EURUSD", "-48.20", "2026-12-11T14:10", "Sell (short)");
  await logTrade(page, "XAUUSD", "62.00", "2026-12-14T09:45");
  await logTrade(page, "NASDAQ", "-15.00", "2026-12-16T15:20");

  const shot = async (name: string, route: string) => {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`), fullPage: true });
  };
  await shot("quick-log", "/dashboard/journal");
  await shot("trade-history", "/dashboard/trades");
  await shot("calendar", "/dashboard/calendar?month=2026-12");
  await shot("analytics", "/dashboard/analytics");
  await shot("import", "/dashboard/trades/import");
  await shot("strategies", "/dashboard/strategies");
  await shot("reviews", "/dashboard/reviews");
  await page.goto("/dashboard/trades");
  await page.getByRole("link", { name: /Open trade in XAUUSD/ }).first().click();
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path.join(OUT, `${tag}-trade-detail.png`), fullPage: true });
});
