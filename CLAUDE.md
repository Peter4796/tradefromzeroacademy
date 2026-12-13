# CLAUDE.md: working rules for Trading From Zero Academy

## Project
Greenfield educational platform for tradefromzeroacademy.com. Read `docs/PRODUCT_BLUEPRINT.md` and `docs/IMPLEMENTATION_ROADMAP.md` before significant work. Current phase is recorded in `docs/HANDOVER.md`.

## Non-negotiables
- Never publish unapproved educational content. Unreviewed articles must not appear in pages, search or sitemaps.
- Never present placeholder, demonstration or simulated data as a real user's result or as a real product.
- No fabricated founder credentials, testimonials, track records or performance statistics.
- No live payments, live DNS changes, public deployment or outbound email without explicit founder authorization.
- Financial arithmetic uses `decimal.js` through `src/lib/finance/`. Never use binary floats for money.
- Unknown values are `null`, never `0`. Unknown risk never yields an R-multiple.
- Private resources are authorized on the server. Client-side route protection is not sufficient.
- Keep planned routes honest: `StatusPage` states the real status.

## Technical rules
- Node 22 (`.nvmrc`). Use npm and commit `package-lock.json`.
- Next.js 16: read `node_modules/next/dist/docs/` before using a framework API. Route `params` is a Promise.
- Tailwind v4 is configured through the Turbopack loader in `next.config.ts`. Design tokens live in `src/app/globals.css`.
- Keep business logic (`src/lib`) separate from presentation (`src/components`).
- Add a unit test for every financial formula, with a hand-derived reference value.
- Before reporting a phase complete: `npm run check` must pass, and desktop and mobile layouts must be inspected.

## Commit conventions
Logical checkpoints, one concern per commit. Include the Co-Authored-By trailer required by the session.
