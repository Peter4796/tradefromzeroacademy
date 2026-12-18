import { expect, test, type APIRequestContext, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * P5 viewport matrix: every journal page at 320, 375, 390, 430, 768, 1024 and 1440 px.
 * Asserts: no WCAG 2.1 AA axe violations, and no horizontal page overflow. Records (does not assert) controls smaller
 * than 44 x 44 CSS px, so the count is visible and reviewed rather than hidden. Runs against the test server with
 * synthetic test accounts only.
 */

const PASSWORD = "a long test passphrase";
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440];
const PAGES = ["/dashboard/journal", "/dashboard/trades", "/dashboard/trades/import", "/dashboard/calendar", "/dashboard/analytics", "/dashboard/strategies", "/dashboard/reviews"];

function uniqueEmail() {
  return `e2e-viewport-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
}

async function tokenFor(request: APIRequestContext, to: string, marker: RegExp): Promise<string> {
  const res = await request.get("/api/test/outbox");
  const mail = (await res.json()) as { to: string; text: string }[];
  const latest = [...mail].reverse().find((m) => m.to === to && marker.test(m.text));
  const match = latest?.text.match(/token=([A-Za-z0-9_-]+)/);
  if (!match) throw new Error("no verification token for the test account");
  return match[1];
}

async function signIn(page: Page, request: APIRequestContext, email: string) {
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

/** Visible interactive controls smaller than 44 x 44 CSS px. Reported, not asserted. */
async function smallTargets(page: Page): Promise<{ label: string; w: number; h: number }[]> {
  return page.$$eval("a[href], button, input:not([type=hidden]), select, textarea, summary", (els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none" && !el.classList.contains("sr-only");
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        const label = (el.textContent || el.getAttribute("aria-label") || el.getAttribute("name") || el.tagName).trim().slice(0, 40);
        return { label, w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((t) => t.w < 44 || t.h < 44),
  );
}

test.describe.configure({ mode: "serial" });

test("journal pages at every target width: no axe violations, no horizontal overflow", async ({ page, request }, testInfo: TestInfo) => {
  test.setTimeout(600_000);
  const email = uniqueEmail();
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, request, email);
  await page.goto("/dashboard/accounts");
  await page.getByLabel("Account name").fill("Viewport account");
  await page.getByLabel("Starting balance").fill("5000");
  await page.getByLabel("Opened on").fill("2026-12-01");
  await page.getByRole("button", { name: "Add account" }).click();
  await expect(page.getByRole("status").filter({ hasText: /created/ })).toContainText("created");

  const report: { width: number; path: string; axe: string[]; overflowPx: number; smallTargets: number; sample: string[] }[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const overflowPx = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
      const small = await smallTargets(page);
      report.push({ width, path, axe: axe.violations.map((v) => v.id), overflowPx, smallTargets: small.length, sample: small.slice(0, 12).map((t) => `${t.label} ${t.w}x${t.h}`) });
      expect(axe.violations, `${width}px ${path}: ${axe.violations.map((v) => v.id).join(", ")}`).toEqual([]);
      expect(overflowPx, `${width}px ${path} overflows horizontally by ${overflowPx}px`).toBe(0);
    }
  }
  // Optional: write the report where the founder review can read it (P5_REPORT_DIR). Contains no user data.
  const dir = process.env.P5_REPORT_DIR;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "viewport-report.json"), JSON.stringify(report, null, 2));
  }
  void testInfo;
});
