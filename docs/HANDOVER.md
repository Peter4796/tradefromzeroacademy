# Handover

## Current phase
P1 review refinements complete. **Stop point: awaiting founder approval of the visual foundation before P2.**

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

## What to do next (P2)
1. Founder approves the first set of articles and the curriculum.
2. Add MDX content, with the review statuses in `docs/CONTENT_GOVERNANCE.md`.
3. Build the gold position size and risk-to-reward calculators with the formulas in `docs/FINANCIAL_CALCULATIONS.md`.

## Blockers
- E-book title, cover, manuscript and description.
- Course price and final curriculum approval.
- Payment provider verification.
- Email domain verification for Resend.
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
