import { test } from "@playwright/test";
import path from "node:path";

/**
 * Captures the founder review package. Runs only with REVIEW=1.
 * Output: review-package/screenshots (git-ignored).
 */
test.skip(!process.env.REVIEW, "set REVIEW=1 to capture the founder review package");

const OUT = path.join(process.cwd(), "review-package", "screenshots");
const PAGES: [string, string][] = [
  ["/", "homepage"],
  ["/learn", "free-academy"],
  ["/course", "premium-course"],
  ["/ebook", "ebook"],
  ["/journal", "trading-journal"],
];

// Sticky headers repeat in stitched full-page captures; pin them for capture only.
const PIN_HEADER = "header { position: static !important; }";

test.describe("desktop", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop"));

  for (const [url, name] of PAGES) {
    test(`desktop full page ${name}`, async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState("load");
      await page.addStyleTag({ content: PIN_HEADER });
      await page.screenshot({ path: `${OUT}/desktop-${name}.png`, fullPage: true });
    });
  }

  test("desktop navigation bar", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("load");
    await page.locator("header").screenshot({ path: `${OUT}/desktop-navigation.png` });
  });

  test("desktop quick log and workspace", async ({ page }) => {
    await page.goto("/journal");
    await page.waitForLoadState("load");
    await page.addStyleTag({ content: "header { display: none !important; }" });
    await page.locator("#workspace form").screenshot({ path: `${OUT}/desktop-quick-log.png` });
    await page.getByLabel("Net P&L (USD)").fill("240");
    await page.getByLabel(/Risk/).fill("100");
    await page.getByRole("button", { name: "Add to demonstration" }).click();
    await page.locator("#workspace").screenshot({ path: `${OUT}/desktop-journal-workspace.png` });
  });
});

test.describe("mobile", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "mobile"));

  for (const [url, name] of PAGES) {
    test(`mobile full page ${name}`, async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState("load");
      await page.addStyleTag({ content: PIN_HEADER });
      await page.screenshot({ path: `${OUT}/mobile-${name}.png`, fullPage: true });
    });
  }

  test("mobile navigation menu open", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("load");
    await page.locator("header summary").click();
    await page.screenshot({ path: `${OUT}/mobile-navigation-open.png` });
  });

  test("mobile quick log", async ({ page }) => {
    await page.goto("/journal");
    await page.waitForLoadState("load");
    await page.addStyleTag({ content: "header { display: none !important; }" });
    await page.locator("#workspace form").screenshot({ path: `${OUT}/mobile-quick-log.png` });
  });
});

/**
 * Component-level captures for the founder package: dashboard panels, calendar,
 * chart, footer and mobile workspace. Desktop and mobile in separate tests.
 */
test.describe("component captures", () => {
  test("component captures on the appropriate device", async ({ page }, info) => {
    const d = info.project.name === "desktop";
    await page.goto("/journal");
    await page.waitForLoadState("load");
    await page.addStyleTag({ content: "header { display: none !important; }" });
    const prefix = d ? "desktop" : "mobile";
    await page.locator("#workspace dl").first().screenshot({ path: `${OUT}/${prefix}-dashboard-kpis.png` });
    await page.locator("#workspace h3", { hasText: "December 2026" }).locator("xpath=ancestor::div[contains(@class,'p-6')][1]").screenshot({ path: `${OUT}/${prefix}-trading-calendar.png` });
    await page.locator("#workspace .recharts-responsive-container").first().screenshot({ path: `${OUT}/${prefix}-balance-chart.png` });
    if (!d) await page.screenshot({ path: `${OUT}/mobile-journal-workspace-top.png` });
    if (d) {
      await page.goto("/");
      await page.waitForLoadState("load");
      await page.locator("footer").screenshot({ path: `${OUT}/desktop-footer.png` });
    }
  });
});
