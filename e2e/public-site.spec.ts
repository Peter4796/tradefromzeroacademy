import { expect, test } from "@playwright/test";

const LIVE_PAGES = [
  { path: "/", heading: /Understand the market/ },
  { path: "/learn", heading: /Trading education that explains/ },
  { path: "/course", heading: /structured programme/ },
  { path: "/ebook", heading: /Trading E-book/ },
  { path: "/journal", heading: /Easy to record/ },
  { path: "/tools", heading: /Calculators that show/ },
  { path: "/about", heading: /Trading education for people/ },
  { path: "/contact", heading: /Get in touch/ },
  { path: "/risk-disclosure", heading: /Risk disclosure/ },
];

const PLANNED_PAGES = ["/start-here", "/research", "/journey", "/glossary", "/sign-in", "/sign-up", "/privacy", "/terms"];

for (const page of LIVE_PAGES) {
  test(`renders ${page.path} with a single h1 and no console errors`, async ({ page: p }) => {
    const errors: string[] = [];
    p.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    p.on("pageerror", (err) => errors.push(err.message));

    const response = await p.goto(page.path);
    expect(response?.status()).toBe(200);
    await expect(p.locator("h1")).toHaveCount(1);
    await expect(p.locator("h1")).toContainText(page.heading);
    expect(await p.title()).not.toBe("");
    expect(errors).toEqual([]);
  });
}

for (const path of PLANNED_PAGES) {
  test(`${path} states its status honestly`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByText("Status", { exact: true })).toBeVisible();
  });
}

test("unknown routes return a 404 page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /not here/ })).toBeVisible();
});

test("sitemap lists only live public pages and excludes private areas", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("<loc>https://tradefromzeroacademy.com/journal</loc>");
  expect(xml).not.toContain("/dashboard");
  expect(xml).not.toContain("/sign-in");
  expect(xml).not.toContain("/learn/category/");
});

test("robots.txt disallows private areas", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Disallow: /dashboard");
  expect(txt).toContain("Disallow: /admin");
  expect(txt).toContain("Sitemap: https://tradefromzeroacademy.com/sitemap.xml");
});

test("security headers are present", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});

test("homepage has the four product pathways and an honest newsletter state", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Free Academy", "Complete Trading Course", "Trading E-book", "Trading Journal"]) {
    await expect(page.getByRole("link", { name: new RegExp(name) }).first()).toBeVisible();
  }
  await expect(page.getByText("Sign-up opens when our email service is connected")).toBeVisible();
  await expect(page.getByRole("button", { name: "Subscribe" })).toBeDisabled();
});

test("journal workspace derives outcome and R-multiple live, without saving", async ({ page }) => {
  await page.goto("/journal#workspace");
  const form = page.locator("form").first();
  await form.getByLabel("Net P&L (USD)").fill("240");
  await form.getByLabel(/Risk/).fill("100");
  await expect(form.getByText("+2.40R")).toBeVisible();
  await expect(form.getByText("Win", { exact: true })).toBeVisible();

  await form.getByLabel("Net P&L (USD)").fill("-95");
  await form.getByLabel(/Risk/).fill("");
  await expect(form.getByText("Loss", { exact: true })).toBeVisible();
  // Unknown risk must not be treated as zero.
  await expect(form.getByText("—").first()).toBeVisible();
});

test("adding a trade updates the analytics and is labelled as not saved", async ({ page }) => {
  await page.goto("/journal#workspace");
  await expect(page.getByText("Sample account + 0 yours")).toBeVisible();
  await page.getByLabel("Net P&L (USD)").fill("50");
  await page.getByRole("button", { name: "Add to demonstration" }).click();
  await expect(page.getByRole("status").filter({ hasText: "It is not saved." })).toBeVisible();
  await expect(page.getByText("Sample account + 1 yours")).toBeVisible();
  await expect(page.getByRole("button", { name: /Remove/ }).first()).toBeVisible();

  await page.getByRole("button", { name: "Reset to sample" }).click();
  await expect(page.getByText("Sample account + 0 yours")).toBeVisible();
});

test("an empty net P&L is refused with a clear message, not silently accepted", async ({ page }) => {
  await page.goto("/journal#workspace");
  await page.getByRole("button", { name: "Add to demonstration" }).click();
  await expect(page.locator('p[role="alert"]')).toContainText("Enter the net P&L");
  await expect(page.getByText("Sample account + 0 yours")).toBeVisible();
});

test("primary navigation reaches each core product", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1440) < 1024) {
    await page.locator("header summary").click();
    await page.locator("header").getByRole("link", { name: /Trading Journal/ }).click();
  } else {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Trading Journal" }).click();
  }
  await expect(page).toHaveURL(/\/journal$/);
});
