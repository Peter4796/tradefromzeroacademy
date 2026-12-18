# Production deployment runbook

Status: **not deployed.** Preparation only. This file lists variable names and purposes. It never contains values.

## 1. Environment variables (set in the Vercel project, Production environment only)

| Name | Required in production | Purpose | Notes |
|---|---|---|---|
| `APP_ENV` | **yes, mandatory** | Must be `production`. | If unset, the code runs in development mode (local file database, outbox email). Confirm after deploying: `/dashboard` shows "Accounts are not open yet" and `/sign-up` shows the closed notice. |
| `DATABASE_URL` | no, for the first launch | Connection string for the production Neon branch. | Leave unset at first launch: the public site does not need it, and accounts and the journal show a notice. Set it only after the guarded migration procedure (section 3) has succeeded. Secret. Never in source control. |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://tradefromzeroacademy.com` | Used for links in email and metadata. |
| `TRUST_PROXY` | yes (`1`) | Lets the secure-cookie decision read `x-forwarded-proto` from Vercel. | Only set behind the platform proxy. |
| `EMAIL_DELIVERY` | recommended `resend` | Chooses the mail provider. | Production defaults to `resend` when unset. |
| `RESEND_API_KEY` | yes, once domain verified | Resend credential. | Secret. Sending stays off until the domain is verified. |
| `EMAIL_FROM` | yes, once domain verified | Sender address on the verified domain. | Must be on the verified domain. |
| `REGISTRATION_OPEN` | no (leave unset) | `1` opens new sign-ups in production. | Keep unset until confirmation and recovery are verified live. |
| `ATTACHMENT_DIR` | no | Local screenshot directory. | Not used in production: uploads are off there. |

Not read by the code, deliberately: `PAYMENT_PROVIDER`, `PAYMENT_TEST_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET`, `BLOB_READ_WRITE_TOKEN`. Payments and Blob are not enabled.

Development and test only (must never be set in production): `TEST_DATABASE_URL`, `PGLITE_DIR`, `NEON_TEST`, `BENCH_*`.

## 2. Production security checks (status)

| Check | Status |
|---|---|
| HTTPS only; `Strict-Transport-Security` header | HSTS added (`max-age=31536000`). `includeSubDomains`/`preload` deliberately deferred. Verify on the live domain after deploy. |
| Secure session cookies | Secure is set when the site URL is https, or when `x-forwarded-proto` says https and `TRUST_PROXY=1`. Verify on the live domain. |
| Registration | Closed in production unless `REGISTRATION_OPEN=1` (commit 31f96c9). |
| Screenshot uploads | Off in production; the upload route returns 503 (commit 3f01e2b). |
| Payments | No payment variable is read; no payment route is reachable. |
| Email | Fails closed: production without a valid Resend key does not send. |
| Cross-user isolation | Every journal service takes the owner; screenshot delivery is owner-checked; tests cover cross-user denial (journal-db and Playwright specs). |
| Administrator access to journal data | No administrator code path reads journal tables (checked by search). |
| Account deletion | Removes stored screenshot files before rows; keeps the account if a file cannot be removed (commit bf6c6b1). |
| Rate limiting | Per-email and per-client buckets in `rate_limit_buckets`. Cleanup of expired rows is not yet scheduled; to do before launch. |
| Content-Security-Policy | Not set. Needs a tested policy compatible with Next.js. To do before launch. |
| Private pages | `Cache-Control: private, no-store` on dashboard and authentication pages. |

## 3. Migration readiness (production Neon branch)

Migration 0001 (`0001_p4_journal`) is **not** purely additive. It relaxes some `NOT NULL` constraints on `trades`, replaces several check constraints, adds columns and indexes, and drops one index. It contains no `DROP TABLE`, `DROP COLUMN`, `DELETE`, `UPDATE` or `TRUNCATE`.

- Drizzle applies all pending migrations inside one transaction (checked in the installed `drizzle-orm` source). A failure rolls back the whole set.
- Production has never received journal writes, so existing `trades` rows (if any) come only from P3 and are checked by the constraints as they are added.
- Recovery plan before running:
  1. Verify the production endpoint is the production branch (host and database name only).
  2. Read-only inspection: table list, row counts for `trades`, `trade_attachments`, the migrations table, and the current schema fingerprint. No writes.
  3. Create a Neon branch copy of production named `pre-p5-migration` as a restore point (a copy, not a change).
  4. Apply migration 0001 in one run, then `db:verify` against the reference fingerprint.
  5. If verification fails, restore from the restore-point branch; do not patch production by hand.

## 4. GitHub and Vercel

- Repository: private, `tradefromzeroacademy`, under the account `Peter4796`. Created by the founder in the browser, then connected with the founder's own git credentials (no token is shared with this session).
- Before the first push: history scan completed (no connection strings with real credentials, no private keys, no founder email; `.env*`, `.local/`, screenshots and test output are never tracked).
- Vercel: the project is linked to the GitHub repository; production deploys from `main`.

## 5. First launch: steps (public site, accounts closed)

Environment variables to set in Vercel (Production only): `APP_ENV=production`, `NEXT_PUBLIC_SITE_URL=https://tradefromzeroacademy.com`, `TRUST_PROXY=1`. Nothing else is needed for the public site. Leave `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM` and `REGISTRATION_OPEN` unset.

Production branch: `release`. Pushes to `main` must not reach production.

After the first deployment, check on the live domain:
- Public pages load, including `/` and `/learn`.
- `/dashboard` shows the accounts-closed notice (not a login prompt or an error).
- `/sign-up` shows the closed notice (no form).
- Response headers include `Strict-Transport-Security` and `X-Content-Type-Options: nosniff`.
- Plain `http://` redirects to `https://`.

Domain: add `tradefromzeroacademy.com` (and `www`, redirecting to the apex) in the Vercel project's Domains settings, then set the DNS records Vercel shows at your registrar. DNS changes are made by the founder at the registrar, following Vercel's instructions.
