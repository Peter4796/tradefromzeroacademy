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
| 29 | 2026-12-14 | Articles are MDX with metadata in typed TypeScript modules | MDX cannot hold TypeScript types; metadata must be type-checked and unit-tested |
| 30 | 2026-12-14 | Article status gates visibility: draft, review, approved, published | Only published articles that pass validation reach pages, search or the sitemap |
| 31 | 2026-12-14 | Founder preview is a separate server (`npm run preview:drafts`, port 3200) guarded by `REVIEW_PREVIEW=1` | Drafts are viewable for review without changing the public build |
| 32 | 2026-12-14 | Seven draft articles, one more than requested (costs) | Later lessons depend on costs; all are drafts and none is public |
| 33 | 2026-12-14 | No citation invented; sources show "Address not yet confirmed" | Prevents fabricated references; the founder confirms addresses and editions |
| 34 | 2026-12-14 | Drawdown amount and percentage computed independently | The largest loss and the largest percentage loss can occur at different points |
| 35 | 2026-12-14 | Cash flows excluded from drawdown; included in the real balance | A deposit must not hide or create a trading loss |
| 36 | 2026-12-14 | Calendar days use IANA timezones via `Intl`; UTC default; invalid zone falls back to UTC | Trades near midnight must fall on the correct local day |
| 37 | 2026-12-14 | Risk is normalised to starting balance and labelled "not historical risk" | The balance at entry is not stored, so historical risk cannot be computed |
| 38 | 2026-12-14 | Balance charts use stepped lines | Smoothing implies values between recorded points |
| 39 | 2026-12-14 | Calculators round position size down and refuse when the minimum lot exceeds the plan | Rounding up would exceed the intended risk |
| 40 | 2026-12-14 | Broker specifications are inputs; none is built in | Specifications vary by broker and change over time |
| 41 | 2026-12-14 | Losing-streak model assumes independent trades at a fixed win rate | A simple model with its limits stated; dependence is not modelled |
| 42 | 2026-12-14 | Order book simulator uses price-time priority and is labelled as a teaching model | Not the market, not connected to any broker, places no real orders |
| 43 | 2026-12-14 | Journal timezone choice is session-only, default UTC | Storing a preference needs accounts (P3); UTC keeps server and client output identical |
| 44 | 2026-12-14 | Calculators and order book enabled on the public site | Within the P2 scope the founder authorised; each states its formula, limits and simulation status |
| 45 | 2026-12-14 | Lesson outlines are proposals; no lesson content written | Founder requires review before lesson content is built |
| 46 | 2026-12-14 | Persistent-account items deferred to P3/P4 and tracked in the roadmap | Founder instruction: keep P2 within the calculation layer |


## 2026-12-15 — P3 engineering decisions

- **Public site and workspace are separate layouts.** Marketing pages live in the `(site)` route group, which carries the public header and footer. The dashboard has its own shell. URLs are unchanged. Reason: the shared header showed "Sign in" and "Create account" to signed-in users. Unknown routes use a root not-found page that renders the site header itself.
- **Email delivery modes.** `outbox` (in-memory, never sent) is the default outside production. `resend` is the default in production and requires both `RESEND_API_KEY` and `EMAIL_FROM`. A malformed `EMAIL_FROM` in production fails closed. Reason: development and test must never send real mail.
- **Resend is called over HTTP with `fetch`.** No SDK dependency is added. Errors never include the key or the recipient.
- **Workspace and authentication responses are `no-store`.** Reason: account pages must not be stored by a shared cache.
- **Dev test database is single-connection.** End-to-end runs use one worker. Parallel runs produced sign-up failures that were not reproduced serially. The root cause is not isolated.
- **Dependencies.** `tsx` is a declared dev dependency for the migration script. `@electric-sql/pglite` is listed as an external server package so the bundler does not process it.


## 2026-12-17 — P3 completion decisions

- **Database handle shared across server bundles.** The PGlite or Neon handle is cached on `globalThis`. Reason: each Next bundle opened its own PGlite on the same folder, which caused concurrent sign-up failures.
- **Test runs never use the development database.** `APP_ENV=test` selects `TEST_DATABASE_URL` only. Blank strings count as unset. Reason: a test run must not reach a real branch by accident.
- **Migrations and schema checks take an explicit target.** `--target=dev|test`. Production is refused. `db:verify` is read-only and compares the live schema with an in-memory reference.
- **Per-client rate limits are off unless `TRUST_PROXY=1`.** Forwarded headers are otherwise spoofable. Addresses are stored only as a hash prefix.
- **The session cookie's `Secure` flag follows the request protocol.** Reason: the site URL defaults to https, so local sign-in failed in WebKit, which drops `Secure` cookies over http://localhost.
- **Workspace navigation wraps on desktop** and keeps a horizontal scroll on mobile.
- **Firefox and WebKit run on request** (`E2E_BROWSERS`), so the default check does not depend on them being installed.
- **Neon pricing is not verified.** The page could not be read. The estimate says so, rather than using unverified figures.


## 2026-12-18 — P3 conditions and P4 start

- **Neon stays on the free plan.** Founder decision. No paid service is activated.
- **Resend is approved as the provider, and sending stays disabled** until credentials and the sending domain are configured.
- **The order book is kept as a simplified educational model.** Its limitations are disclosed on the page.
- **Calculator presets are editable and labelled as examples.** The gold preset shows a visible notice that it is not a broker specification.
- **Expired rate-limit buckets are purged** with probability 0.02 per attempt, keeping 24 hours of history.
- **Secure cookies follow trusted proxies only.** `X-Forwarded-Proto` is read only when `TRUST_PROXY=1`. Localhost is never marked Secure.
- **Journal trades carry a net source.** `entered` means the user typed the net figure and it is stored as is. `computed` means it was calculated from gross P&L, commission, fees and swap. Costs are never subtracted from an entered net.
- **Unknown values stay unknown.** Missing risk gives no R-multiple. Missing fields are shown as "Not recorded", never zero.
- **No aggregation across currencies.** The calendar and analytics show one account at a time. Multi-account totals need an explicit conversion method, which is not built.
- **Cash flows are separate from trading profit.** Deposits and withdrawals appear in the balance history only.
- **Behaviour flags are tri-state** (yes, no, not recorded). "Not recorded" is kept separate from "no".
- **Duplicate prevention** uses a per-form submission key with a unique index on (user, key). Repeated or simultaneous saves create one trade. CSV import also skips rows matching an existing trade on account, instrument, direction, closing time to the millisecond, and net.
- **Screenshots:** up to 5 MB and 6 per trade, PNG, JPEG or WebP only.
- **Timezone:** the browser's zone is stored in a cookie and used by default. A choice in Settings marks the timezone manual and overrides the browser. Storage is UTC.
- **Migration 0001 applied to the Neon development and test branches only.** Both were verified to match the reference schema. Production was not touched.
