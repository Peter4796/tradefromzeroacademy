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
