import { test } from "@playwright/test";

/**
 * Captures review screenshots into docs/screenshots. Runs only when
 * SCREENSHOTS=1 so the regular suite stays fast.
 */
test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to capture review screenshots");

const PAGES: [string, string][] = [
  ["/", "home"],
  ["/learn", "free-academy"],
  ["/course", "course"],
  ["/ebook", "ebook"],
  ["/journal", "journal"],
];

for (const [path, name] of PAGES) {
  test(`screenshot ${name}`, async ({ page }, testInfo) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const device = testInfo.project.name;
    await page.screenshot({ path: `docs/screenshots/${name}-${device}.png`, fullPage: false });
  });
}

test("screenshot journal preview sections", async ({ page }, testInfo) => {
  await page.goto("/journal");
  await page.waitForLoadState("networkidle");
  const device = testInfo.project.name;
  await page.locator("#preview").screenshot({ path: `docs/screenshots/quick-log-${device}.png` });
});
