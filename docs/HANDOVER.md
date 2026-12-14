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
