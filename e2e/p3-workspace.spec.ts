import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * P3 workspace: registration, email verification, sign-in, accounts, cash flows, cross-user access, password
 * reset, protected routes and account deletion. Runs against the test server (APP_ENV=test) with its own
 * PGlite database. Emails are unique per run, so the database may persist between runs.
 */

const PASSWORD = "a long test passphrase";

function uniqueEmail(tag: string) {
  return `e2e-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
}

/** Reads the latest email sent to an address from the test outbox and returns its token. */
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

async function registerAndVerify(page: Page, request: APIRequestContext, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("Check your inbox");
  const token = await tokenFor(request, email, /verify|Confirm/);
  await page.goto(`/verify-email?token=${token}`);
  await page.getByRole("button", { name: "Confirm my email address" }).click();
  await expect(page).toHaveURL(/\/sign-in\?verified=1/);
}

/** Submits the sign-in form. Failure cases assert on the alert; success cases use signInToDashboard. */
async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/** Signs in and waits for the server to redirect to the workspace, so the next step never races the action. */
async function signInToDashboard(page: Page, email: string, password = PASSWORD) {
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/dashboard$/);
}

/** The form's own error alert. Next.js also renders an empty role="alert" route announcer, which is excluded. */
function formAlert(page: Page) {
  return page.getByRole("alert").filter({ hasText: /\S/ });
}

test.describe("authentication", () => {
  test("the workspace redirects an unauthenticated visitor to sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard|\/sign-in\?next=\/dashboard/);
  });

  test("a new user confirms the address, signs in and reaches an empty workspace", async ({ page, request }) => {
    const email = uniqueEmail("flow");
    await registerAndVerify(page, request, email);
    await signInToDashboard(page, email);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await expect(page.getByText("No accounts yet")).toBeVisible();
  });

  test("a wrong password and an unknown address give the same message", async ({ page, request }) => {
    const email = uniqueEmail("wrong");
    await registerAndVerify(page, request, email);
    await signIn(page, email, "not the right password");
    await expect(formAlert(page)).toContainText("Email or password is not correct.");
    await signIn(page, uniqueEmail("ghost"), "not the right password");
    await expect(formAlert(page)).toContainText("Email or password is not correct.");
  });

  test("an unconfirmed account cannot enter the workspace", async ({ page }) => {
    const email = uniqueEmail("unverified");
    await page.goto("/sign-up");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("Check your inbox");
    await signIn(page, email);
    await expect(page).toHaveURL(/\/verify-email/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/verify-email/);
  });

  test("password reset replaces the password and the old one stops working", async ({ page, request }) => {
    const email = uniqueEmail("reset");
    await registerAndVerify(page, request, email);
    await page.goto("/forgot-password");
    await page.getByLabel("Email address").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("If an account exists");
    const token = await tokenFor(request, email, /reset/i);
    await page.goto(`/reset-password?token=${token}`);
    const newPassword = "a brand new passphrase";
    await page.getByLabel("New password", { exact: true }).fill(newPassword);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("Your password has been changed");
    await signIn(page, email, PASSWORD);
    await expect(formAlert(page)).toContainText("Email or password is not correct.");
    await signInToDashboard(page, email, newPassword);
  });
});

test.describe("accounts and cash flows", () => {
  test("a user creates an account, records a deposit, and sees the cash balance", async ({ page, request }) => {
    const email = uniqueEmail("accounts");
    await registerAndVerify(page, request, email);
    await signInToDashboard(page, email);
    await page.goto("/dashboard/accounts");
    await page.getByLabel("Account name").fill("E2E live account");
    await page.getByLabel("Starting balance").fill("10000");
    await page.getByLabel("Opened on").fill("2026-12-01");
    await page.getByRole("button", { name: "Add account" }).click();
    await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("Account \"E2E live account\" created.");

    await page.getByRole("link", { name: "E2E live account" }).first().click();
    await expect(page.getByRole("heading", { name: "E2E live account" })).toBeVisible();
    await page.getByLabel("Amount (USD)").fill("250.50");
    await page.getByRole("button", { name: "Record" }).click();
    await expect(page.getByRole("status").filter({ hasText: /\S/ }).filter({ hasText: /\S/ })).toContainText("Deposit recorded");
    await expect(page.getByText("$10,250.50").first()).toBeVisible();
    await expect(page.getByText("Trading profit is added in a later phase.")).toBeVisible();
  });

  test("another user cannot open the account by its address, and gets the same not-found response", async ({ browser, page, request }) => {
    const ownerEmail = uniqueEmail("owner");
    await registerAndVerify(page, request, ownerEmail);
    await signInToDashboard(page, ownerEmail);
    await page.goto("/dashboard/accounts");
    await page.getByLabel("Account name").fill("Owner only");
    await page.getByLabel("Starting balance").fill("500");
    await page.getByLabel("Opened on").fill("2026-12-01");
    await page.getByRole("button", { name: "Add account" }).click();
    await expect(page.getByRole("status").filter({ hasText: /\S/ })).toContainText("created");
    const href = await page.getByRole("link", { name: "Owner only" }).first().getAttribute("href");
    expect(href).toMatch(/^\/dashboard\/accounts\/[0-9a-f-]{36}$/);

    const other = await browser.newContext();
    const otherPage = await other.newPage();
    try {
      const intruderEmail = uniqueEmail("intruder");
      await registerAndVerify(otherPage, otherPage.context().request, intruderEmail);
      await signInToDashboard(otherPage, intruderEmail);
      const response = await otherPage.goto(href!);
      expect(response?.status()).toBe(404);
      await expect(otherPage.getByText("Owner only")).toHaveCount(0);
      // A made-up address of the right shape gives the same response.
      const missing = await otherPage.goto("/dashboard/accounts/00000000-0000-4000-8000-000000000000");
      expect(missing?.status()).toBe(404);
      // A malformed address is handled safely.
      const malformed = await otherPage.goto("/dashboard/accounts/not-an-id");
      expect(malformed?.status()).toBe(404);
    } finally {
      await other.close();
    }
  });

  test("an invalid starting balance is refused with a field message", async ({ page, request }) => {
    const email = uniqueEmail("invalid");
    await registerAndVerify(page, request, email);
    await signInToDashboard(page, email);
    await page.goto("/dashboard/accounts");
    await page.getByLabel("Account name").fill("Bad balance");
    await page.getByLabel("Starting balance").fill("-40");
    await page.getByLabel("Opened on").fill("2026-12-01");
    await page.getByRole("button", { name: "Add account" }).click();
    await expect(formAlert(page)).toContainText("Starting balance must be zero or a positive amount");
  });
});

test.describe("account deletion", () => {
  test("deletion needs the typed word and the password, and a wrong password deletes nothing", async ({ page, request }) => {
    const email = uniqueEmail("delete");
    await registerAndVerify(page, request, email);
    await signInToDashboard(page, email);
    await page.goto("/dashboard/settings");
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await page.getByLabel("Your password").fill("wrong password here");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(formAlert(page)).toContainText("nothing was deleted");
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("a confirmed deletion removes the account, and the old credentials stop working", async ({ page, request }) => {
    const email = uniqueEmail("gone");
    await registerAndVerify(page, request, email);
    await signInToDashboard(page, email);
    await page.goto("/dashboard/settings");
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await page.getByLabel("Your password").fill(PASSWORD);
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page).toHaveURL(/\/\?deleted=1/);
    await signIn(page, email);
    await expect(formAlert(page)).toContainText("Email or password is not correct.");
  });
});

test("private and authentication routes stay out of the sitemap and are disallowed for crawlers", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const route of ["/dashboard", "/sign-in", "/sign-up", "/verify-email", "/forgot-password", "/reset-password"]) {
    expect(xml).not.toContain(`${route}<`);
    expect(xml).not.toMatch(new RegExp(`${route}["/<]`));
  }
  const txt = await (await request.get("/robots.txt")).text();
  for (const route of ["/dashboard", "/sign-in", "/sign-up", "/verify-email", "/forgot-password", "/reset-password"]) {
    expect(txt).toContain(`Disallow: ${route}`);
  }
});

async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`);
}

test("authentication and workspace pages have no WCAG 2.1 AA violations", async ({ page, request }) => {
  const found: Record<string, string[]> = {};
  const check = async (label: string) => {
    const violations = await axeViolations(page);
    if (violations.length) found[label] = violations;
  };
  await page.goto("/sign-up");
  await check("/sign-up");
  await page.goto("/sign-in");
  await check("/sign-in");
  await page.goto("/forgot-password");
  await check("/forgot-password");

  const email = uniqueEmail("axe");
  await registerAndVerify(page, request, email);
  await signInToDashboard(page, email);
  await check("/dashboard");
  await page.goto("/dashboard/accounts");
  await check("/dashboard/accounts");
  await page.goto("/dashboard/settings");
  await check("/dashboard/settings");
  await page.goto("/dashboard/journal");
  await check("/dashboard/journal (placeholder)");
  expect(found).toEqual({});
});
