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
| 14 | 2026-12-14 | Interactive journal workspace replaces the static preview on /journal | Blueprint asks for a demonstration a visitor can try without registration |
| 15 | 2026-12-14 | Workspace state is client-side only and resets on reload | Blueprint says demonstration records must not be stored |
| 16 | 2026-12-14 | Analytics live in a pure module (`src/lib/journal/analytics.ts`) | One calculation path for the demonstration and the future live journal |
| 17 | 2026-12-14 | Homepage shows a compact journal snapshot; full workspace is on /journal | Homepage height was 16,175 px at 390 px; full dashboard repeated on the homepage |
| 18 | 2026-12-14 | Gold accent token darkened to `#7A5C26` | Previous value measured 4.45:1 on the gold tint; AA requires 4.5:1 |
| 19 | 2026-12-14 | Calendar rebuilt as a native table | Previous div-based grid had invalid ARIA roles and overflowed mobile widths |
| 20 | 2026-12-14 | Scrollable data tables are focusable, named regions | axe requires scrollable regions to be keyboard-reachable |
| 21 | 2026-12-14 | Mobile grids are explicit single columns (`grid-cols-1`) | Implicit auto tracks let content widen the layout |
| 22 | 2026-12-14 | Stale-server risk documented: restart the server after every build | A stale `next-server` process served an old build and produced false Lighthouse failures |
| 23 | 2026-12-14 | Breadcrumb band uses the hero surface colour | Removes the visible seam between breadcrumb and hero |
| 24 | 2026-12-14 | Headline set as two deliberate lines at every breakpoint | Fixes the orphaned word "market." at desktop width |
| 25 | 2026-12-14 | Typographic apostrophes (’) in visible copy | Consistency with the editorial typeface |
| 26 | 2026-12-14 | Founder decisions recorded in `docs/FOUNDER_DECISIONS.md` | Single source for confirmed and open decisions |
| 27 | 2026-12-14 | Journal status stated strictly in `docs/JOURNAL_IMPLEMENTATION_STATUS.md` | Prevents demonstration behaviour being read as production functionality |
| 28 | 2026-12-14 | Free and premium split proposed in `docs/FREE_VS_PREMIUM_PROPOSAL.md` | Requires founder decision; not implemented |
