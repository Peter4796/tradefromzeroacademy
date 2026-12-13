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
