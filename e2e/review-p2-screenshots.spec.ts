import { test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Captures the P2 founder review screenshots. Runs only with REVIEW=1.
 * Articles are read from the draft preview server (http://localhost:3200, started with
 * `npm run preview:drafts`). Everything else is read from the public build.
 * Output: review-package/screenshots/p2 (git-ignored).
 */
test.skip(!process.env.REVIEW, "set REVIEW=1 to capture the P2 founder review screenshots");

const OUT = path.join(process.cwd(), "review-package", "screenshots", "p2");
const PREVIEW = "http://localhost:3200";
const ARTICLES = [
  "what-is-trading",
  "how-prices-form",
  "bid-ask-spread-order-types",
  "leverage-margin-liquidation-risk",
  "position-size-risk-management",
  "trading-journal-why-keep-one",
  "costs-spread-commission-slippage",
];
const PUBLIC = [
  ["/learn/pathways/foundations", "pathway-foundations"],
  ["/tools/gold-position-size", "calculator-gold-position-size"],
  ["/tools/position-size", "calculator-position-size"],
  ["/tools/risk-reward", "calculator-risk-reward"],
  ["/tools/expectancy", "calculator-expectancy"],
  ["/tools/drawdown-recovery", "calculator-drawdown-recovery"],
  ["/tools/losing-streak-simulator", "calculator-losing-streak"],
  ["/tools/order-book-simulator", "order-book-simulator"],
];

const PIN_HEADER = "header { position: static !important; }";

test.beforeAll(() => fs.mkdirSync(OUT, { recursive: true }));

for (const project of ["desktop", "mobile"] as const) {
  test.describe(project, () => {
    test.beforeEach(({}, info) => test.skip(info.project.name !== project));

    for (const slug of ARTICLES) {
      test(`${project} article ${slug}`, async ({ page }) => {
        await page.goto(`${PREVIEW}/review/articles/${slug}`);
        await page.waitForLoadState("load");
        await page.addStyleTag({ content: PIN_HEADER });
        await page.screenshot({ path: `${OUT}/${project}-article-${slug}.png`, fullPage: true });
      });
    }

    for (const [url, name] of PUBLIC) {
      test(`${project} ${name}`, async ({ page }) => {
        await page.goto(url);
        await page.waitForLoadState("load");
        await page.addStyleTag({ content: PIN_HEADER });
        await page.screenshot({ path: `${OUT}/${project}-${name}.png`, fullPage: true });
      });
    }
  });
}
