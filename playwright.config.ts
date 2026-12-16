import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * Uses an installed Chrome by default to avoid downloading a bundled browser.
 * Override with PLAYWRIGHT_CHROME_PATH on machines where Chrome lives elsewhere.
 */
const CHROME_PATH =
  process.env.PLAYWRIGHT_CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/**
 * E2E_DATABASE=neon runs the suite against the Neon test branch (TEST_DATABASE_URL from .env.local) on port 3110.
 * The default runs against a local file database on port 3100. The development database is never used by tests.
 */
const NEON = process.env.E2E_DATABASE === "neon";
const PORT = NEON ? 3110 : 3100;
if (NEON) process.loadEnvFile(path.join(process.cwd(), ".env.local"));

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // A remote database can take several seconds to wake from idle; local runs keep the tighter limits.
  timeout: NEON ? 90_000 : 30_000,
  expect: { timeout: NEON ? 20_000 : 5_000 },
  // Two workers. They exercise concurrent requests against the shared database handle (see src/db/client.ts).
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions: { executablePath: CHROME_PATH } },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions: { executablePath: CHROME_PATH } } },
    // Firefox and WebKit run only when requested, e.g. E2E_BROWSERS=chromium,firefox,webkit, because they must be
    // installed separately with `npx playwright install firefox webkit`.
    ...(process.env.E2E_BROWSERS ?? "").split(",").includes("firefox")
      ? [{ name: "firefox-desktop", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } } }]
      : [],
    ...(process.env.E2E_BROWSERS ?? "").split(",").includes("webkit")
      ? [{ name: "webkit-desktop", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } }]
      : [],
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    env: NEON
      ? { APP_ENV: "test", TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? "" }
      : { APP_ENV: "test", TEST_DATABASE_URL: "", PGLITE_DIR: ".local/pglite-e2e" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
