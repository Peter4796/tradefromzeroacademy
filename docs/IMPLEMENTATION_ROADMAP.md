# Implementation roadmap and status

Legend: **Implemented** (built), **Tested** (automated or verified), **Partial**, **Planned**, **Blocked**, **Awaiting founder approval**.

| Phase | Scope | Status |
|---|---|---|
| P0 | Foundation: Next.js 16, TypeScript strict, Tailwind v4, tokens, components, Vitest, ESLint, docs | Implemented, tested |
| P1 | Public website: homepage, four product pages, journal workspace, Free Academy, tools, legal and status pages, SEO foundations | Implemented and tested: 84 end-to-end, 36 unit, axe clean, Lighthouse ≥99. **Awaiting founder approval of the visual foundation before P2** |
| P2 | MDX content, articles, glossary, course lessons, quizzes, calculators | Planned. Awaiting approved content |
| P3 | PostgreSQL, Drizzle, Auth.js, profiles, authorization | Planned |
| P4 | Journal core (accounts, quick log, trades, analytics, calendar, strategies, reviews, screenshots, CSV) | Planned. Calculation engine partly implemented |
| P5 | Journal refinement and usability testing | Planned |
| P6 | E-book delivery, course entitlements, payments in test mode, email, admin | Planned. **Blocked** on approved e-book file, course price, payment provider and email domain verification |
| P7 | Production readiness | Planned |
| P8 | Deployment and DNS | Planned. **Requires separate authorization** |

## Known gaps in P1
- Articles, lessons, tools and several legal pages are placeholders with honest status.
- The journal quick log does not save. Accounts do not exist.
- Newsletter is disabled.
- Legal documents are drafts.
