# P4 journal design: database-backed trading journal

Status: design for P4 implementation (2026-12-18). Reconciles the founder's P4 brief with `docs/IMPLEMENTATION_ROADMAP.md`, `docs/JOURNAL_PRODUCT_REQUIREMENTS.md`, `docs/JOURNAL_IMPLEMENTATION_STATUS.md`, `docs/FINANCIAL_CALCULATIONS.md` and the P3 checkpoint. Where the brief and an earlier decision differ, this document says which one applies.

## Founder conditions carried into P4

- Remain on the Neon free plan. Migrations run only on the development and test branches.
- Resend stays disabled until the founder configures credentials and the sending domain.
- The order book simulator is retained as a simplified educational model, with its limitations disclosed.
- Calculator presets are editable and carry a visible notice that they are not broker specifications (done, commit `5bd3129`).
- Rate-limit cleanup is implemented (`b379052`). Secure cookies trust forwarded protocol only behind `TRUST_PROXY=1` (`7813ce3`).
- HSTS and production security verification are **launch requirements**. They are recorded in `docs/SECURITY_AND_PRIVACY.md` and are not implemented in P4, because they depend on the production domain.

## Scope decisions

| Brief item | P4 decision |
|---|---|
| Quick log (account, instrument, buy or sell, closed time, net P&L) | Built. Account and instrument are remembered as visible, editable defaults. P&L, prices and screenshots are never reused. |
| Optional details (prices, size, stop, target, planned risk, costs, timestamps, session, strategy, timeframe, emotion, plan adherence, mistakes, lessons, tags) | Built. Behind a disclosure. Nothing optional is required. |
| Behavioural flags (FOMO, revenge, overtrading, premature exit, moved stop, risk violation) | Built as nullable per-trade flags. Null means not recorded. |
| Before and after screenshots | Built with a local private store. Remote storage is not activated (see below). |
| Multiple accounts | Built. The dashboard, calendar and analytics show **one account (one currency) at a time**. Cross-account and cross-currency totals are not offered, because no conversion method has been approved. |
| Strategies and tags | Built. Strategies are versioned: editing the description creates a new version, and trades keep the version they were recorded under. |
| Daily, weekly and monthly reflections | Built as optional text. Weekly and monthly reviews already exist in the schema. |
| CSV export and import | Built. Import has preview, field mapping, validation and duplicate detection. Broker files are not parsed beyond the mapping step. |
| Broker integrations, MT5, automated execution | Not built. Out of scope by the brief. |
| Open trades, partial exits, scaling | Not built. Statuses `open` and `cancelled` exist in the schema for later phases; P4 creates only closed trades. |
| Multi-currency conversion | Not built. Amounts are never summed across currencies. |

## Money and P&L rules

- Storage: `numeric(20,4)` for money and `numeric(20,8)` for prices and quantities. Arithmetic uses decimal.js.
- **Net P&L is authoritative.** When the user enters net P&L, that value is stored as entered (`net_source = 'entered'`). Costs entered alongside it are recorded for information and are **never subtracted again**.
- If net P&L is left empty and gross P&L is entered, net is computed as gross − commission − swap − other costs and stored with `net_source = 'computed'`. The form shows the computed value before saving.
- Costs: commission and other costs are non-negative. Swap is signed, because it can be a credit.
- Unknown values are `null`, never `0`. An unknown planned risk yields no R-multiple.
- Breakeven (net exactly 0) counts in the win-rate denominator and ends both streaks.
- Trades are summarised with the existing `src/lib/finance/trade-metrics.ts` functions. The journal adds no second implementation of the same formulas.

## Time rules

- Every instant is stored as `timestamptz` in UTC.
- The form takes local wall-clock time and an IANA timezone name. `zonedLocalToUtc` converts it. A local time that does not exist (spring-forward gap) is refused with a message. An ambiguous local time (fall-back overlap) uses the earlier offset, and this is stated in the form help.
- Display timezone: follows the browser by default (`tfz_tz` cookie, set by a small client component). A manual choice in Settings is stored with `timezone_manual = true` and overrides the browser. Until a zone is known the display is UTC.
- Calendar days, weekdays and weeks (Monday start) are computed in the display timezone.

## Duplicate prevention and concurrency

- Each quick-log form carries a `clientRequestId` generated once per form mount. A unique index on `(user_id, client_request_id)` makes a second submission with the same id a no-op, which returns the existing trade. Double-clicks and network retries therefore create one trade.
- Editing uses optimistic concurrency: the form sends the `version` it loaded, and an update applies only when the stored version still matches. Otherwise the user is told the trade changed and is shown the current values.
- Import duplicate detection compares account, instrument, side, closed time (to the millisecond) and net P&L, against existing trades and earlier rows in the same file. Duplicates are skipped and reported, never silently merged.

## Ownership and authorisation

- Every journal function takes the user id from the server session. Form fields never supply an owner.
- Any resource owned by another user (trade, account, strategy, attachment, review, export) is reported as not found, the same as a missing one.
- Attachment files are never publicly addressable. They are served only by an authorised route with `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` and a MIME type taken from validated magic bytes, never from the file name.
- Exports are generated for the signed-in owner only, with `no-store`.

## Attachments

- Interface `AttachmentStore` with `put`, `get` and `delete`. Implemented by `LocalAttachmentStore`, which writes under `ATTACHMENT_DIR` (default `.local/attachments`, which is git-ignored). The directory must not be inside `public/` or `.next/`, and the store refuses to start otherwise.
- Accepted types: PNG, JPEG and WebP, identified by magic bytes. Maximum 5 MiB per file and 6 per trade.
- Storage keys are generated server-side as `<user>/<trade>/<uuid>.<ext>`. File names supplied by the user are kept only as display text.
- Remote private storage (for example an S3-compatible bucket) is **not activated**. It needs credentials and a paid service, which the founder has not approved. The `AttachmentStore` interface is the place to add it.

## CSV import and export

- Export: one row per trade, with UTC timestamps, all optional fields and the net P&L with its source. Text cells that begin with `=`, `+`, `-`, `@` or a tab are prefixed with an apostrophe to block spreadsheet formula injection. Numbers are never prefixed.
- Import: at most 1 MB and 1,000 rows. The user maps columns (auto-suggested from header names). Required targets: instrument, side, closed time, net P&L. Side accepts buy, sell, long or short. Closed time accepts an ISO instant with offset, or a local date-time that is interpreted in the chosen timezone.
- The preview and the import both re-validate the file on the server. The preview never writes. The commit writes only valid, non-duplicate rows, in one transaction, and records an `import_records` row.

## Analytics definitions

- Dashboard summary: `summarizeClosedTrades` (win rate, profit factor, expectancy, average win and loss, streaks, R where risk is known).
- Closed-trade drawdown: `maxRealizedDrawdown` on starting balance plus cumulative closed P&L. Labelled "closed-trade drawdown, not intraday or mark-to-market".
- Balance history: `buildAccountTimeline`, which includes deposits and withdrawals. Cash flows never count as trading profit.
- Breakdowns (instrument, strategy, session, weekday, plan adherence, each behavioural flag): sample size shown with every row. Groups under 30 trades carry the label "small sample: not evidence of an edge". Unrecorded values form a "not recorded" group. They are never treated as zero or as a category.
- Calendar: daily net realised P&L, trade count, profitable and losing days, weekly and monthly totals, for one account in the display timezone.

## Testing commitments

- Hand-derived reference values for every calculation (`src/lib/journal/*.test.ts`).
- Database tests on in-memory PostgreSQL (PGlite) for every resource, including cross-user isolation of trades, attachments, strategies, reviews and exports.
- Concurrency: simultaneous identical submissions create one trade, and simultaneous edits of one version apply once.
- Integration on the Neon **test** branch (`NEON_TEST=1`).
- Browser tests on Chrome, Firefox and WebKit at desktop and mobile widths, with axe checks.
- Quick-log timing measured automatically. This is **not** a human usability measurement, and it is reported under that name.

## Known limitations to state in the review package

- Multi-account views are per account. No conversion between currencies.
- Attachments are stored on the local disk of the server. This is adequate for development and a single server only. Production storage needs a decision.
- The journal does not compute open-trade or mark-to-market results.
- Statistical significance is not tested. Small samples are labelled, not corrected.
- Time-of-day analysis uses the stored closed time. The opened time is optional and is not used for duration yet.


## Status (2026-12-18)

Implemented and tested as described in JOURNAL_IMPLEMENTATION_STATUS.md. Awaiting founder review. Open items are in FOUNDER_DECISIONS.md.
