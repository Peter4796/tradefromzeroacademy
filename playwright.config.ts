import { defineConfig, devices } from "@playwright/test";

/**
 * Uses an installed Chrome by default to avoid downloading a bundled browser.
 * Override with PLAYWRIGHT_CHROME_PATH on machines where Chrome lives elsewhere.
 */
const CHROME_PATH =
  process.env.PLAYWRIGHT_CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // One worker. Two or more workers made requests share the single in-process test database, which produced
  // intermittent sign-up failures that did not reproduce with one worker. The cause is not isolated yet.
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    launchOptions: { executablePath: CHROME_PATH },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run start -- -p 3100",
    env: { APP_ENV: "test", PGLITE_DIR: ".local/pglite-e2e" },
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
