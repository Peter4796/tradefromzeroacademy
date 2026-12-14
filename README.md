# Trading From Zero Academy

Educational platform for [tradefromzeroacademy.com](https://tradefromzeroacademy.com): a free academy, a premium course, a USD 5 e-book and a free trading journal, sharing one brand and one account system.

**Tagline:** Understand the market. Question the hype.

## Status

Phases P0 (foundation) and P1 (public website) are implemented. Authentication, the database, the journal back end, the course, payments and administration are not yet built. See [`docs/IMPLEMENTATION_ROADMAP.md`](docs/IMPLEMENTATION_ROADMAP.md) and [`docs/HANDOVER.md`](docs/HANDOVER.md).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Recharts · decimal.js · Zod · Vitest · Playwright.

Planned: Neon PostgreSQL, Drizzle ORM, Auth.js, MDX, Resend, private object storage, Vercel.

## Requirements

- Node.js 22 (pinned in `.nvmrc`). Next.js 16 requires Node 20.9 or later.
- npm (the lockfile is committed).
- For end-to-end tests: Google Chrome installed at `/Applications/Google Chrome.app`, or set `PLAYWRIGHT_CHROME_PATH`.

## Commands

```bash
npm install
npm run dev          # local development server (http://localhost:3000)
npm run typecheck    # TypeScript, no emit
npm run lint         # ESLint
npm test             # unit tests (Vitest)
npm run build        # production build
npm run build && npm run test:e2e   # end-to-end (Playwright, desktop + mobile; starts the server itself)
REVIEW=1 npx playwright test e2e/review-screenshots.spec.ts   # founder review screenshots
npm run check        # typecheck, lint, unit, build and end-to-end in sequence
npm run preview:drafts  # founder review only: serves draft articles at /review/articles on http://localhost:3200 (never deploy this)
SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts   # refresh docs/screenshots
```

## Documentation

All project documents live in `docs/`. `CLAUDE.md` holds the working rules for future development sessions.

## Important

Content is educational only. Nothing on this site is financial advice, a trading signal or a promise of profit. Demonstration journal data is fictional and labelled as such.
