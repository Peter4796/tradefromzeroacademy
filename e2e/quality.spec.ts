import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const LIVE = [
  "/",
  "/learn",
  "/learn/pathways",
  "/learn/pathways/foundations",
  "/course",
  "/ebook",
  "/journal",
  "/tools",
  "/tools/gold-position-size",
  "/tools/position-size",
  "/tools/risk-reward",
  "/tools/expectancy",
  "/tools/drawdown-recovery",
  "/tools/losing-streak-simulator",
  "/tools/order-book-simulator",
  "/about",
  "/contact",
  "/risk-disclosure",
];
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440];

async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`);
}

for (const path of LIVE) {
  test(`axe finds no WCAG 2.1 AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    expect(await axeViolations(page)).toEqual([]);
  });
}

test("journal workspace, expanded and after adding a trade, passes axe", async ({ page }) => {
  await page.goto("/journal");
  await page.getByText("More details").click();
  await page.getByLabel("Net P&L (USD)").fill("120");
  await page.getByRole("button", { name: "Add to demonstration" }).click();
  expect(await axeViolations(page)).toEqual([]);
});

test.describe("responsive layout at required widths", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "width matrix runs once on the desktop project");
  });

  for (const width of WIDTHS) {
    test(`no horizontal overflow at ${width}px on every live page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const problems: string[] = [];
      for (const path of LIVE) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) problems.push(`${path}: ${overflow}px`);
      }
      expect(problems).toEqual([]);
    });
  }
});

test("keyboard user can add a demonstration trade without a mouse", async ({ page }) => {
  await page.goto("/journal");
  await page.locator("#workspace").scrollIntoViewIfNeeded();
  const pnl = page.getByLabel("Net P&L (USD)");
  await pnl.focus();
  await expect(pnl).toBeFocused();
  await page.keyboard.type("75");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "It is not saved." })).toBeVisible();
  await expect(pnl).toBeFocused();
});

test("skip link and focus indicators are visible to keyboard users", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeVisible();
  // Any focused link must show a non-empty outline when focused by keyboard.
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as HTMLElement).outlineStyle);
  expect(outline).not.toBe("none");
});

test("internal links on live pages all resolve", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "link check runs once on the desktop project");
  const broken: string[] = [];
  const seen = new Set<string>();
  for (const path of LIVE) {
    await page.goto(path);
    const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      const target = href.split("#")[0] || path;
      if (seen.has(target)) continue;
      seen.add(target);
      const res = await request.get(target);
      if (res.status() >= 400) broken.push(`${target} -> ${res.status()} (linked from ${path})`);
    }
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(10);
});
