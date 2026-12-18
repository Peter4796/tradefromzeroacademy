# Handover

## Current phase
**P3 implemented and verified; stop point: awaiting founder approval of the P3 review package. P4 must not start before that approval.** Earlier phases: P1 visual foundation and P2 content and calculators (conditional approval). Details in the P3 section below.

Founder review package: `review-package/` in the project root, and `tradefromzeroacademy-review-package.zip` in the same folder.

## How to run
```bash
nvm use            # reads .nvmrc (Node 22)
npm install
npm run dev
```

## Where things are
- Pages: `src/app`. Content registries: `src/content`. Financial engine: `src/lib/finance`.
- Design tokens: `src/app/globals.css`.
- Route status and sitemap: `src/lib/site-config.ts`.

## What to do next (after P3 approval)
1. Founder approves the first set of articles and the curriculum.
2. Add MDX content, with the review statuses in `docs/CONTENT_GOVERNANCE.md`.
3. Build the gold position size and risk-to-reward calculators with the formulas in `docs/FINANCIAL_CALCULATIONS.md`.

## Blockers
- E-book title, cover, manuscript and description.
- Course price and final curriculum approval.
- Payment provider verification.
- Email domain verification for Resend (Resend is approved; sending is not enabled).
- Legal review of privacy, terms and risk disclosure.


## P2 handover (2026-12-14)

**Phase state.** P2 is implemented and tested. The work stops at the P2 review checkpoint. P3 has not started and requires separate approval.

**Commits (P2, in order).** `5adad42` financial corrections; `e53250b` calculators; `7f2a00f` order book engine; `f25bbb0` MDX content system with seven draft articles; `3c884b6` curriculum structure; `c790793` calculator and simulator interfaces; `58ec800` journal timezone choice; `40279a1` end-to-end tests. Documentation is in the commit that follows.

**Verified (see `docs/TESTING.md`).** `npm run check` passed: typecheck, lint, 162 unit tests, production build, and 150 end-to-end tests on desktop and mobile Chrome.

**Run locally.**
- Public site: `npm run build && npm run start -- -p 3000`, then `http://localhost:3000`.
- Founder draft preview: `npm run build && npm run preview:drafts`, then `http://localhost:3200/review/articles`. Do not deploy or share this.

**Outstanding defects and gaps.**
1. Lighthouse not run for the P2 pages.
2. Firefox and WebKit not run. Only system Chrome was used.
3. Screenshots of the P2 pages (article pages with the preview banner, pathways, calculators, order book, desktop and mobile) are to be captured for the founder package.
4. The layout's default canonical link points at the homepage on every page. The draft preview is `noindex`, so this has no search effect. It should be made per-page before any article is published.
5. Three browser-launch timeouts occurred during test runs (see `docs/TESTING.md`).
6. Legacy files from P1 remain in place and are not deleted: the stale root ZIP `tradefromzeroacademy-review-package.zip` and the bare-named Lighthouse JSON files in `review-package/qa/lighthouse/`.

**Decisions needing founder approval.**
- Approval of each of the seven draft articles (status moves only on approval).
- Individual lesson outlines and premium course price.
- Source addresses and editions for each article's references.
- Whether the timezone default should be UTC or the browser's zone.
- Whether the calculators and order book may go public at their current wording.


## P3 handover (updated 2026-12-17)

**Status: P3 is implemented and verified locally and on the Neon test branch. The P3 review package is ready for founder review. P4 has NOT started and must not start until the founder approves the P3 package.**

Completed since the last update:

- Migrations applied to the Neon development and test branches. Both report `Schema matches reference: true`. Production was not touched.
- Neon integration tests: 8 of 8 pass on the test branch.
- Workspace browser suite on Neon: 12 of 12 pass (desktop project).
- Concurrent registration: root cause was several server bundles opening their own PGlite handle on the same folder. Fixed by sharing one handle on `globalThis`. Concurrency tests pass in memory and on a file database.
- Authentication hardening: per-client limits (sign-in, registration, reset), active only when `TRUST_PROXY=1`. Unit tests cover the limits and the client key.
- Session cookie: `Secure` now follows the request protocol. This fixed sign-in in WebKit.
- Workspace navigation: wraps on desktop, scrolls inside its own row on mobile. No page overflow at 390 px.
- P2 calculator and order book technical review written: `docs/P2_CALCULATOR_ORDERBOOK_REVIEW.md`. Last traded price added; the simplified-book wording strengthened.
- Firefox and WebKit: 12 of 12 each for the workspace suite, after the cookie fix.
- Lighthouse on sign-in and dashboard (desktop and mobile): accessibility and best practices 100; performance 99–100; SEO 63–66 by design (`noindex`).

Still open, and stated plainly:

1. **Neon pricing is unverified.** The Neon pricing page could not be read (timeouts). Resend and Vercel figures were verified. See docs/INFRASTRUCTURE_COST_ESTIMATE.md.
2. **Resend is not enabled.** Set `EMAIL_DELIVERY=resend` (or run with `APP_ENV=production`), `RESEND_API_KEY` and `EMAIL_FROM` when the domain is ready. Send a single test message to yourself first.
3. **Founder decisions** listed in `docs/P2_CALCULATOR_ORDERBOOK_REVIEW.md` (wording, self-fill limitation, presets).
4. Rate-limit table cleanup and HSTS are not implemented (see docs/AUTH_ARCHITECTURE.md).
5. The P2 public journal demonstration is unchanged. The P4 journal work is not started.


## P4 handover (2026-12-18)

- **Phase:** P4 trading journal implemented; awaiting founder review. P5 not started.
- **Where things are:** journal logic in `src/lib/journal/`, storage in `src/lib/storage/`, pages in `src/app/dashboard/`, route handlers in `src/app/api/journal/`, server actions in `src/app/actions/journal.ts`.
- **Before using the test server:** run `npm run build` first. The browser tests serve the production build.
- **Database:** migration 0001 is on dev and test only. Production needs your approval.
- **Open decisions:** see FOUNDER_DECISIONS.md, items 1–6.
- **Do not** activate paid storage, Resend, or deploy without approval.
