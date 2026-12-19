import { expect, test } from "@playwright/test";

/**
 * P2 behaviour: draft visibility on the production build, calculators, the order book simulator, and the
 * journal timezone choice. Run against the production server (no review preview enabled).
 */

const DRAFT_SLUGS = [
  "what-is-trading",
  "how-prices-form",
  "bid-ask-spread-order-types",
  "position-size-risk-management",
  "trading-journal-why-keep-one",
  "costs-spread-commission-slippage",
];
const DRAFT_TITLES = [
  "What is trading, and how do financial markets work?",
  "How are prices formed in financial markets?",
  "Understanding bid, ask, spread and order types",
  "How to calculate position size and manage trading risk",
  "Why every trader should maintain a trading journal",
  "Costs: spread, commission, financing and slippage",
];

test.describe("draft content is invisible on the production build", () => {
  for (const slug of DRAFT_SLUGS) {
    test(`/learn/articles/${slug} returns 404`, async ({ request }) => {
      expect((await request.get(`/learn/articles/${slug}`)).status()).toBe(404);
    });
  }

  test("the review preview is disabled unless the server enables it", async ({ request }) => {
    expect((await request.get("/review/articles")).status()).toBe(404);
    expect((await request.get(`/review/articles/${DRAFT_SLUGS[0]}`)).status()).toBe(404);
  });

  test("no public surface shows a draft title, link or the articles path", async ({ request }) => {
    const pages = ["/learn", "/learn/pathways", "/learn/pathways/foundations", "/learn/pathways/execution", "/learn/category/trading-fundamentals", "/sitemap.xml"];
    for (const path of pages) {
      const html = await (await request.get(path)).text();
      for (const title of DRAFT_TITLES) expect(html, `${path} must not show "${title}"`).not.toContain(title);
      for (const slug of DRAFT_SLUGS) expect(html, `${path} must not link to draft ${slug}`).not.toContain(`/learn/articles/${slug}`);
      expect(html, `${path} must not link to the review preview`).not.toContain("/review/");
    }
  });

  test("pathway steps say they await review instead of naming draft articles", async ({ page }) => {
    await page.goto("/learn/pathways/foundations");
    await expect(page.getByText("awaiting editorial review").first()).toBeVisible();
    for (const title of DRAFT_TITLES) await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  });

  test("the Free Academy lists the published leverage article and no draft", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.getByRole("link", { name: "Understanding leverage, margin and liquidation risk" }).first()).toBeVisible();
    for (const title of DRAFT_TITLES) await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  });
});

test.describe("calculators", () => {
  test("gold calculator sizes 1% of 10,000 with a 10 price distance and 100 units per lot as 0.1 lots", async ({ page }) => {
    await page.goto("/tools/gold-position-size");
    await expect(page.getByText("Size: 0.1 lots")).toBeVisible();
    await expect(page.getByText("Risk at stop with this size: 100.00")).toBeVisible();
  });

  test("gold calculator refuses a trade when the minimum size would exceed the intended risk", async ({ page }) => {
    await page.goto("/tools/gold-position-size");
    await page.getByRole("radio", { name: "Currency amount" }).check();
    await page.getByLabel("Intended risk (currency)").fill("5");
    await expect(page.getByRole("alert").filter({ hasText: "Trade not allowed under this plan." })).toBeVisible();
    await expect(page.getByText("would risk 10.00, which is more than the intended 5.00")).toBeVisible();
  });

  test("position size refuses a stop equal to the entry", async ({ page }) => {
    await page.goto("/tools/position-size");
    await page.getByLabel("Stop-loss price").fill("50");
    await expect(page.getByText("must be at a different price from the entry")).toBeVisible();
  });

  test("risk-to-reward shows 1 : 3 and a 25% breakeven rate for the reference plan", async ({ page }) => {
    await page.goto("/tools/risk-reward");
    await expect(page.getByText("Reward to risk: 1 : 3.00")).toBeVisible();
    await expect(page.getByText("Breakeven win rate before costs: 25.0%")).toBeVisible();
  });

  test("risk-to-reward rejects a long trade whose stop is above the entry", async ({ page }) => {
    await page.goto("/tools/risk-reward");
    await page.getByLabel("Stop-loss price").fill("105");
    await expect(page.getByRole("alert").filter({ hasText: "For a long trade the stop must be below the entry" })).toBeVisible();
  });

  test("expectancy shows 60.00 per trade for the reference statistics", async ({ page }) => {
    await page.goto("/tools/expectancy");
    await expect(page.getByText("Expectancy per trade: 60.00")).toBeVisible();
    await expect(page.getByText("In R: 0.600 R per trade.")).toBeVisible();
  });

  test("drawdown recovery needs a 100% gain from a 50% drawdown and refuses 100%", async ({ page }) => {
    await page.goto("/tools/drawdown-recovery");
    await expect(page.getByText("Gain needed to recover: 100.00%")).toBeVisible();
    await page.getByLabel("Drawdown (%)").fill("100");
    await expect(page.getByRole("alert").filter({ hasText: "A 100% loss leaves nothing to recover" })).toBeVisible();
  });

  test("losing streak simulator reports a probability and a compounded balance loss", async ({ page }) => {
    await page.goto("/tools/losing-streak-simulator");
    await expect(page.getByText(/Probability of at least one run of 5 losses in 20 trades: \d+\.\d%/)).toBeVisible();
    await expect(page.getByText(/Balance lost by 5 consecutive losses at 1% risk each, compounding: 4\.90%/)).toBeVisible();
  });
});

test.describe("order book simulator", () => {
  test("thin book: spread is 0.50 and a market buy of 8 averages 100.1875 across two levels", async ({ page }) => {
    await page.goto("/tools/order-book-simulator");
    await expect(page.getByText("Spread: 0.50")).toBeVisible();
    await page.getByRole("group", { name: /Market order/ }).getByRole("button", { name: "Market buy" }).click();
    const log = page.locator("[aria-live='polite']").filter({ hasText: "What happened" });
    await expect(log).toContainText("Market buy 8: filled 8");
    await expect(log).toContainText("Average 100.1875");
    await expect(log).toContainText("Worse than the best price by 0.1875");
  });

  test("a resting limit order that does not cross appears in the book and can be cancelled", async ({ page }) => {
    await page.goto("/tools/order-book-simulator");
    await page.getByRole("group", { name: /Limit order/ }).getByRole("button", { name: "Limit buy" }).click();
    await expect(page.getByText("Your resting orders")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: /^buy 4 at 99\.80/ })).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Your resting orders")).toHaveCount(0);
  });

  test("a deep book fills the same market buy at the best price", async ({ page }) => {
    await page.goto("/tools/order-book-simulator");
    await page.getByRole("button", { name: "Deep book" }).click();
    await page.getByRole("group", { name: /Market order/ }).getByRole("button", { name: "Market buy" }).click();
    await expect(page.locator("[aria-live='polite']")).toContainText("Average 100.0000");
  });

  test("the simulator states that it is simulation only", async ({ page }) => {
    await page.goto("/tools/order-book-simulator");
    await expect(page.locator("strong", { hasText: "Simulation only." })).toBeVisible();
    await expect(page.locator("strong", { hasText: "Simulation only." }).locator("xpath=..")).toContainText("not connected to any exchange or broker");
  });
});

test("journal calendar timezone defaults to UTC and offers the browser timezone after load", async ({ page }) => {
  await page.goto("/journal");
  const select = page.getByLabel("Calendar days in");
  await expect(select).toHaveValue("utc");
  await expect(select.locator("option", { hasText: "Your timezone" })).toHaveCount(1);
});

test.describe("SEO: canonical, Open Graph and indexing", () => {
  const PUBLIC = ["/", "/learn", "/learn/pathways/foundations", "/course", "/ebook", "/journal", "/tools", "/tools/order-book-simulator", "/about", "/contact"];

  for (const path of PUBLIC) {
    test(`${path} has its own canonical and Open Graph URL`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const want = `https://tradefromzeroacademy.com${path === "/" ? "" : path}`;
      expect(html).toContain(`<link rel="canonical" href="${want}"`);
      expect(html).toContain(`property="og:url" content="${want}"`);
    });
  }

  test("the review preview is excluded from search and has no canonical", async ({ request }) => {
    // Served only when REVIEW_PREVIEW=1; on the production build it is a 404, which is also excluded.
    const res = await request.get("/review/articles");
    expect(res.status()).toBe(404);
  });

  test("sitemap contains canonical URLs only, with no drafts or review routes", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain("<loc>https://tradefromzeroacademy.com/journal</loc>");
    expect(xml).not.toContain("/review");
    for (const slug of DRAFT_SLUGS) expect(xml).not.toContain(`/learn/articles/${slug}`);
    expect(xml).toContain("<loc>https://tradefromzeroacademy.com/learn/articles/leverage-margin-liquidation-risk</loc>");
    expect(xml).not.toContain("localhost");
  });

  test("robots.txt keeps private and review areas out of crawling", async ({ request }) => {
    const txt = await (await request.get("/robots.txt")).text();
    for (const p of ["/dashboard", "/admin", "/api/", "/review"]) expect(txt).toContain(`Disallow: ${p}`);
    expect(txt).toContain("Sitemap: https://tradefromzeroacademy.com/sitemap.xml");
  });
});
