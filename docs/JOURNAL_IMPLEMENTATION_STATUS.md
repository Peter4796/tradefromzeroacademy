# Trading journal: implementation status (updated for P2, 2026-12-14)

This document states exactly what exists. It is deliberately strict: anything not listed under "Fully functional" is not production-ready.

## Short answers
- **Can a visitor create a trade?** Yes, but only as an in-page demonstration. The trade exists in browser memory on the /journal page and is not saved.
- **Can a visitor edit a trade?** No. There is no edit form or edit action anywhere in the product.
- **Can a visitor delete a trade?** Only the demonstration trades they added in the current page session. The 16 sample trades cannot be removed individually; "Reset to sample" restores them.
- **Do the analytics respond?** Yes. Adding or removing a demonstration trade immediately recalculates every panel on the page. Editing does not exist, so it cannot be tested.
- **Where is entered data stored?** Nowhere persistent. It lives in React component state in the page's memory.
- **Does it survive a browser refresh?** No. A refresh, closing the tab, or navigating away and back all discard it.

## Fully functional (in code, unit-tested)
These are implemented and verified by automated tests. They are not yet connected to any database or user account.

| Feature | Where | Verification |
|---|---|---|
| Parse and validate monetary input (decimal-safe) | `src/lib/finance/trade-metrics.ts` | 36 unit tests across the finance and analytics modules |
| Outcome classification (win, loss, breakeven) | same | unit tests |
| R-multiple (net P&L ÷ initial risk; null when risk unknown) | same | unit tests |
| Summary metrics: win rate, profit factor, expectancy, average R, largest win and loss, streaks | same | hand-derived reference values |
| Realized drawdown from closed trades | same | unit tests |
| Analytics: realized balance, risk percentages, plan-adherence groups, strategy and instrument groups, daily P&L | `src/lib/journal/analytics.ts` | unit tests with hand-checked sample figures |
| Input validation on add: P&L must be a number; risk must be greater than zero when given; date must match YYYY-MM-DD | `journal-workspace.tsx` | P&L and risk rules covered by end-to-end tests; date-format rule not separately tested |

## Demonstration functionality (fictional data, not saved)
- The entire /journal workspace runs on a fictional account ("Demonstration account: Gold and FX", starting balance USD 10,000) with 16 sample trades.
- Adding a trade: available within the page session only. The trade is marked "Yours" and is labelled "not saved".
- Removing a trade: available for "Yours" trades only, within the page session only.
- Reset to sample: restores the 16 sample trades.
- The homepage journal snapshot is a static, server-rendered teaser of the same sample data.

## Browser-local persistence
**None.** The codebase contains no use of `localStorage`, `sessionStorage`, `IndexedDB` or cookies for journal data. Verified by search of `src/`.

## Awaiting database integration (P3–P4)
- Persistent trades, so data survives refresh and device changes.
- Editing a trade (no interface exists yet).
- Persistent deletion, with confirmation.
- Trading accounts (create, rename, starting balance, currency).
- Strategies as managed records with versioned rules (currently a fixed list of three strings in the form).
- Deposits and withdrawals as account transactions, excluded from trading P&L.
- Open trades, partial exits and scaling.
- Weekly and monthly reviews.
- Screenshots and attachments in private storage.
- CSV import and export.

## Awaiting authentication (P3)
- Any record tied to a user. Owner-only access enforced on the server.
- Sign-up and sign-in. Both are currently status pages.
- Data export and account deletion.
- User timezone preferences.

## Placeholder interfaces
- `/sign-in`, `/sign-up`: status pages, no form.
- Journal "Create a free account" links: point to the sign-up status page.
- Newsletter form on the homepage: disabled.
- Calculators under /tools: status pages.

## Not yet implemented
- Trade editing of any kind.
- Persistent trade storage of any kind.
- Duplicate-submission protection beyond the in-memory form.
- Draft preservation across interruptions.
- Mobile-specific quick-entry shortcuts.
- Keyboard shortcuts for entry.
- Time-of-day and day-of-week breakdowns (the blueprint requires them; not built).
- Trade duration analysis, emotional-state fields and reflection fields.
- Behavioural tags (FOMO, revenge trading and the rest).
- Multi-currency conversion. The demonstration uses USD only.
- Usability testing of the 10–20 second entry target. Not measured.

## Important limitation of the current design
The analytics recalculate on every change, which is fine for 16 trades. Performance with thousands of trades has not been tested. That is a P5 concern.


## P2 changes (2026-12-14)

**Implemented and unit-tested.**
- Drawdown: the largest monetary drawdown and the largest percentage drawdown are reported separately. A percentage of 0% means no drawdown. An unknown percentage is shown as unknown.
- Cash flows (deposits and withdrawals) change the real account balance and are excluded from trade performance and drawdown. The calculation exists; users cannot yet enter cash flows (P3).
- Calendar days are grouped in a chosen IANA timezone. The default is UTC. The choice applies to the current session only.
- Risk percentages are labelled as normalised to the starting balance, not historical risk. Trades with unknown risk never produce an R-multiple.
- Records with invalid dates or missing amounts are excluded, and the workspace reports the number excluded.
- Balance charts use a stepped line.

**Still demonstration only.** The workspace uses the fictional sample account. Nothing is saved to a server, and the page resets on reload. The sample data is labelled as fictional.

**Deferred to P3 and P4.** Persistent accounts and trades; editing and deletion; multiple accounts; cash-flow entry; a stored timezone preference; private screenshots; strategies; reviews; CSV import and export; the dedicated workspace and mobile quick log. These are tracked in `docs/IMPLEMENTATION_ROADMAP.md`. The quick-entry target is 10 to 20 seconds, with no unnecessary mandatory fields.

**Free status.** The journal remains free to registered users. No purchase is required.


## Status as of 2026-12-18 (P4 implemented, awaiting founder review)

**Built and tested**
- Quick log (account, instrument, direction, closed time, net P&L), with optional details.
- Trade history with filters, sorting, paging, cards on small screens, and CSV export.
- Trade detail with version-checked edit, confirmed delete, and screenshots.
- CSV import with column matching, preview with no writes, and commit with server-side re-validation and duplicate detection.
- Calendar (monthly, one account, timezone selectable), analytics (summary, stepped curve, breakdowns with sample sizes, recorded patterns).
- Strategies with versions (edits create a new version; trades keep theirs), and daily, weekly and monthly reflections.
- Private screenshot store (local) with ownership checks.

**Tests run (2026-12-18)**
- Unit and database tests on the in-memory database: journal core, duplicate races, version conflicts, ownership, filters, strategies, screenshots, reflections, import and export.
- Neon test branch (`NEON_TEST=1`): concurrent duplicate submissions and cross-user isolation on the remote branch.
- Browser tests in desktop and mobile Chrome: logging, duplicates, validation, edit, delete, screenshots, cross-user denial, export, import preview, calendar, and axe WCAG 2.1 AA scans on desktop.
- Screenshots for founder review, with synthetic test trades.

**Not yet done or verified**
- Firefox and WebKit runs for the journal (not run).
- Axe scans on mobile viewports (desktop only).
- Human usability testing. The quick-log timing recorded by the tests is automated scripted input, not a measure of a person.
- Production deployment and production migration (not approved).

**Known limitations**
- No multi-currency totals. No FX conversion.
- No broker connection, no automatic sync, no MT5 import.
- Screenshots are on local disk only; a remote private bucket is not configured.
- CSV import accepts up to 1,000 rows and 1 MB per file. Only one account per import.
- Duplicate detection in import uses account, instrument, direction, closing time and net. It can miss a genuine trade that matches these exactly, and it can skip one wrongly if two real trades match on all of them.
- Closed-trade drawdown only; there is no intraday or open-position view.
- Behaviour flags are self-reported; they do not measure behaviour.
