# Implementation roadmap and status

Legend: **Implemented** (built), **Tested** (automated or verified), **Partial**, **Planned**, **Blocked**, **Awaiting founder approval**.

| Phase | Scope | Status |
|---|---|---|
| P0 | Foundation: Next.js 16, TypeScript strict, Tailwind v4, tokens, components, Vitest, ESLint, docs | Implemented, tested. **Approved by founder** |
| P1 | Public website: homepage, four product pages, journal workspace, Free Academy, tools, legal and status pages, SEO foundations | Implemented and tested. **Approved by founder** (visual foundation, architecture) |
| P2 | MDX content infrastructure, six draft articles (plus one), learning pathways, curriculum structure, six calculators, order book simulator, journal financial corrections | **Implemented and tested. Stopped at the P2 review checkpoint.** Articles remain drafts and are not public. Lesson outlines await founder review |
| P3 | PostgreSQL, Drizzle, Auth.js, profiles, authorization, persistent accounts and cash-flow entry | Planned. **Not started. Requires founder approval** |
| P4 | Journal core: dedicated workspace, mobile quick log (10–20 s target), custom instruments, notes, remembered preferences, edit and delete, database storage, multiple accounts, private screenshots, strategies, reviews, CSV import and export | Planned. Calculation engine implemented and tested (P2) |
| P5 | Journal refinement and usability testing | Planned |
| P6 | E-book delivery, course entitlements, payments in test mode, email, admin | Planned. **Blocked** on approved e-book file, course price, payment provider and email domain verification |
| P7 | Production readiness | Planned |
| P8 | Deployment and DNS | Planned. **Requires separate authorization** |

## Deferred to P3 and P4 (persistent-account items, tracked here)
- Stored deposits and withdrawals with their own entry form. P2 accepts cash flows only in the calculation layer; they are not entered by users.
- Stored timezone preference per user. P2 offers a session-only choice (UTC or browser).
- Persistent trade records, editing and deletion. Demonstration records remain in memory and reset on reload.
- Multiple accounts per user, with separate starting balances.
- Private screenshot storage and access control (admins must not read private journals by default).
- Strategy tags, periodic reviews, CSV import and export.
- Quick-entry defaults and remembered instruments.

## Known gaps after P2
- The six articles are drafts and are visible only on the local review preview (`npm run preview:drafts`). No article is published.
- Lesson outlines are proposals. No lesson content has been written or approved.
- Lighthouse, screenshot capture of the P2 pages, and cross-browser runs (Firefox, Safari) are not complete. See `docs/TESTING.md`.
- The founder review archive is not yet built. It is created at the end of P2.

## Known gaps after P1 (historical)
- Articles, lessons, tools and several legal pages are placeholders with honest status.
- The journal quick log does not save. Accounts do not exist.
- Newsletter is disabled.
- Legal documents are drafts.


## P3 status (2026-12-15)

Done in code and tested on PGlite: schema and migration `0000_p3_core`; registration, verification, sign-in, sessions, reset and deletion; protected workspace; trading accounts with cash flows; settings; Resend sender prepared (not configured).

Waiting on the founder: confirmation that the development and test connection strings point at their own Neon branches. Migrations are **not** yet applied to Neon. Resend sending domain and API key.

Not started: journal entry, trade history, calendar, analytics, strategies, reviews, course progress, purchases. These are P4 and later and are not part of this checkpoint.

## P3 status (2026-12-17)

Complete and verified locally and on the Neon test branch, pending founder approval of the P3 review package. Neon migrations are applied to the development and test branches. Resend is not enabled. P4 has not started.


## P4 — trading journal (2026-12-18)

Implemented, pending founder review: quick log, history, detail and edit, screenshots (local private store), CSV export and import, calendar, analytics, strategies, reflections. Not done: multi-currency totals, broker connections, remote screenshot storage, human usability testing. Next phase not started.
