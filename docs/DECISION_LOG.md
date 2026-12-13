# Decision log

| # | Date | Decision | Reason |
|---|---|---|---|
| 1 | 2026-12-14 | Node 22 pinned in `.nvmrc`; nvm default left unchanged | Next.js 16 needs Node 20.9+; system default kept per instruction |
| 2 | 2026-12-14 | npm as package manager | Per instruction |
| 3 | 2026-12-14 | Next.js 16.5.1, React 19.3.1, Tailwind v4.3.3 | Latest stable at scaffold time |
| 4 | 2026-12-14 | `cacheComponents` and `partialPrefetching` from template removed | Experimental for this phase; keep rendering model predictable |
| 5 | 2026-12-14 | `@types/node` aligned to 22 | Vitest 5 peer range requires 22 or 24+; project runs on Node 22 |
| 6 | 2026-12-14 | Vitest 5 for unit tests; Playwright with installed Chrome | Chromium download from Playwright CDN failed; system Chrome used |
| 7 | 2026-12-14 | No authentication library yet | Auth is P3. Avoid premature dependency |
| 8 | 2026-12-14 | Gold used only for decoration and dark surfaces | Contrast on ivory fails AA for small text |
| 9 | 2026-12-14 | Category pages `noindex` until approved articles exist | Avoid thin content in search |
| 10 | 2026-12-14 | Mobile menu uses `<details>` | Works without JavaScript and is keyboard accessible |
| 11 | 2026-12-14 | Legal pages live but marked draft | Founder asked for risk disclosure on homepage; others remain planned |
| 12 | 2026-12-14 | Demo analytics derived from fictional trades by the production engine | Shows real calculations without implying real results |
| 13 | 2026-12-14 | AI SDK not installed | Not required by approved scope |

Decisions requiring founder approval: course price, e-book title and manuscript, payment provider, email domain verification, legal drafts, final curriculum, founder profile content.
