# Testing

## Commands
- `npm run typecheck`: TypeScript, strict mode.
- `npm run lint`: ESLint with Next.js and TypeScript rules.
- `npm test`: Vitest unit tests (financial engine and formatting).
- `npm run test:e2e`: Playwright, against the production build on port 3100, on desktop Chrome and a Pixel 7 emulation.
- `npm run check`: all of the above plus the production build.

## What is covered
- Financial engine: parsing, outcome classification, R-multiples, risk percentage, summary metrics, edge cases (no trades, no losses, breakevens, unknown risk, streaks, duplicate values), drawdown.
- End-to-end: all live public pages render with one `h1` and no console errors; planned routes state their status; unknown routes return 404; sitemap and robots exclude private areas; security headers present; quick-log derives outcome and R without saving; primary navigation works on desktop and mobile.

## Not yet covered
- Accessibility audit with an automated tool (axe) and manual screen-reader testing.
- Visual regression testing.
- Usability testing for the 10–20 second quick-log target. Not measured.
- Lighthouse performance and SEO scoring.
- Authorization, injection and payment webhook tests (no such features exist yet).

## Known test notes
- The mobile full-page screenshot is not a reliable measure of page height. Use `document.documentElement.scrollHeight` instead.

## P1 review results (2026-12-14)
- Typecheck, lint (0 problems), unit tests (36 of 36), production build (0 warnings): pass.
- End-to-end: 84 pass, 0 fail. 48 are opt-in capture specs and are skipped by default.
- axe (WCAG 2.0/2.1 A and AA): 0 violations on all nine live pages, both profiles, and the workspace before and after adding a trade.
- Horizontal overflow: 0 px at 320, 375, 390, 430, 768, 1024 and 1440 px on every live page.
- Internal links on live pages: all resolve.
- Lighthouse 13.8, five product pages, mobile and desktop: all scores 99 or higher (target 90).
- Raw outputs and the full summary are in `review-package/qa/`.

## Test files
- `src/lib/finance/trade-metrics.test.ts`: financial engine.
- `src/lib/journal/analytics.test.ts`: journal analytics, including hand-checked sample figures (net +465, balance 10,465).
- `e2e/public-site.spec.ts`: rendering, status pages, 404, sitemap, robots, headers, journal workspace behaviour.
- `e2e/quality.spec.ts`: axe, responsive overflow matrix, keyboard flow, internal links.
- `e2e/review-screenshots.spec.ts`: founder review captures (`REVIEW=1`).
- `e2e/screenshots.spec.ts`: docs screenshots (`SCREENSHOTS=1`).

## Lighthouse
Run against the local production server with `CHROME_PATH` set to Google Chrome. Restart the server after every build: a stale process can serve old chunks and produce false results.


## P2 results (2026-12-14, Node 22, commit 40279a1)

Command: `npm run check` (typecheck, lint, unit, production build, end-to-end). Exit status 0.

| Stage | Result |
|---|---|
| Typecheck (`tsc --noEmit`) | Passed |
| Lint (`eslint`) | Passed, no warnings |
| Unit (`vitest run`) | 7 files, 162 tests passed, 0 failed |
| Production build | Compiled; all routes generated; article routes ● SSG with zero published articles; review routes dynamic |
| End-to-end (`playwright test`) | 150 passed, 0 failed, 50 skipped |

The 50 skipped tests are intentional. Some tests run on one project only (the width matrix and the link check run on desktop). The founder screenshot capture (`e2e/review-screenshots.spec.ts`) runs only when `REVIEW=1` is set.

**Unit coverage added in P2.** Financial: drawdown (amount and percentage independently, zero percentage with no drawdown, null for a non-positive start), timezone-aware days (IANA zones, invalid zone fallback), account timeline (cash flows excluded from drawdown, invalid dates and missing amounts excluded with reasons), journal analytics (risk basis, exclusions, null start). Calculators: position size (rounding down, minimum-lot refusal, zero stop distance, stress estimate), risk-to-reward, expectancy, drawdown recovery, losing-streak probability (run-length recurrence). Order book: price-time priority, partial fills, cancellation, replenishment, spread, depth. Content: metadata validation rules (publication requirements, date validity, cross-references, self-reference), pathway prerequisite order, curriculum structure (unique IDs, prerequisites come earlier, objectives and exercises present, journaling starts in Module 1, sizing precedes chart work, ICT examined critically), reading-time helper.

**End-to-end coverage added in P2.** Draft visibility on the production build (article routes 404; review routes 404 without the preview flag; no draft title, link or review path on public pages or the sitemap). Each calculator's reference values and refusals. The order book's spread, fills, resting orders, cancellation and disclaimer. The journal timezone default. The accessibility (axe, WCAG 2.1 AA), width matrix (320, 375, 390, 430, 768, 1024, 1440 px) and internal link checks now include the P2 pages.

**Known test environment issue.** During three runs, a browser context failed to start within 30 seconds (Chrome launch timed out during context setup). Each affected test passed on rerun, and none failed in a test body. Repeated launch timeouts should be investigated before relying on a single run.

**Browsers.** Google Chrome (system installation) is the default desktop and mobile project. Firefox and WebKit run on request with `E2E_BROWSERS=firefox,webkit` (projects `firefox-desktop` and `webkit-desktop`), after `npx playwright install firefox webkit`. On 2026-12-17 the workspace suite (12 tests) passed 12 of 12 in Firefox and 12 of 12 in WebKit. The WebKit failures found earlier were a real product bug (the session cookie was marked Secure over http://localhost, which WebKit drops), and it is fixed. Playwright's bundled browsers are not installed. The earlier Chromium download from Playwright's CDN failed. No browser was installed system-wide.

**Lighthouse.** Not run for the P2 pages in this session. The P1 Lighthouse results (≥99) predate P2 and must not be taken as current for the new pages.

**Screenshots.** The founder screenshot capture covers the P1 pages and is not yet regenerated for P2 (see HANDOVER for status).


## P3 results (2026-12-15, Node 22)

- `npm run check` (typecheck, lint, unit tests, production build, all end-to-end specs): exit 0.
- Unit: 241 of 241 pass across 13 files. Includes schema constraints (23), auth service (20), accounts service (21), email configuration and Resend sender (7), decimal formatter (5).
- End-to-end: 196 pass. Workspace suite (`e2e/p3-workspace.spec.ts`): 24 of 24 pass at one worker (12 tests on desktop and 12 on mobile), covering sign-up, verification, sign-in, reset, cross-user access, validation, deletion, the sitemap and robots rules, and an axe WCAG 2.1 AA check on the authentication and workspace pages.
- Lighthouse (dashboard and auth pages, desktop and mobile, signed-in cookie for workspace pages): accessibility and best practices 100 on every page; performance 99–100; SEO 63–66, with the "is-crawlable" audit failing deliberately because these pages are `noindex`.
- Persistence: a production server restart on the same file database kept the account and its cash balance.

**Not run:** accessibility checks on pages outside the workspace were already covered by the P2 suite.

**Known test limitations:** the dev/test database is single-connection, so parallel runs were not reliable (see DECISION_LOG). Headless Chrome launches were intermittently slow under load.


## P4 journal test inventory (2026-12-18)

- `src/lib/journal/*.test.ts`: time, trade input, analytics, CSV, attachment policy. Hand-derived reference values in the financial tests.
- `src/lib/journal/journal-db.test.ts` (41 tests, in-memory database): persistence, five concurrent identical submissions create one trade, version conflicts, cross-user isolation for trades, strategies, screenshots, reflections, export and import.
- `src/lib/journal/neon.journal.integration.test.ts` (2 tests, `NEON_TEST=1`, test branch only).
- `src/lib/storage/attachment-store.test.ts` (7 tests): traversal refusal, public-folder refusal, no overwrite.
- `e2e/p4-journal.spec.ts` (7 tests × desktop and mobile Chrome).
- `e2e/p4-review-screenshots.spec.ts`: captures review screenshots from synthetic test data.

Run: `npx vitest run`, `NEON_TEST=1 npx vitest run src/lib/journal/neon.journal.integration.test.ts`, `npx playwright test e2e/p4-journal.spec.ts --project=desktop --project=mobile`. Rebuild with `npm run build` before browser runs, because the browser server serves the production build.
