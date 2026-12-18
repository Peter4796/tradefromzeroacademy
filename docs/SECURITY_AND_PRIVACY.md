# Security and privacy

## Implemented now
- Security headers (see `docs/ARCHITECTURE.md`).
- Static pages only: no user input is stored or processed on the server.
- The newsletter form is disabled. Nothing typed is sent anywhere.
- The journal quick log is a client-side demonstration. Values are not stored or transmitted.
- Sitemap and robots exclude private and unapproved routes.

## Planned (required before accounts open)
Server-side authorization on every private resource, Auth.js sessions with secure cookies, rate limiting on authentication and uploads, validated inputs (Zod), signed and time-limited file URLs, secret management outside source control, dependency audits in CI, audit logging for administrative actions, data export and account deletion.

## Rules
- Never collect brokerage passwords or trading account credentials.
- Administrators do not view individual journals by default.
- Secrets never appear in client bundles. `.env*` files are git-ignored, and `.env.example` holds names only.

## Pending
Privacy policy, terms and retention schedule: drafts only, awaiting legal review.


## Launch requirements (recorded 2026-12-18, not yet met)

These are required before any production deployment. None is verified in this repository yet.

- **HSTS.** Strict-Transport-Security must be set on the production host only after HTTPS is confirmed end to end. The value, `max-age`, and preload decision need founder approval.
- **Production security verification.** Re-run the authentication, cookie, rate-limit and journal isolation checks against the production configuration (TRUST_PROXY, Secure cookies, site URL) before launch. Record the results in a dated checkpoint.
- **Email.** Resend stays disabled until the founder configures credentials and verifies the sending domain.

## Journal controls (P4, implemented 2026-12-18)

- Every journal read and write takes the user from the server session. Other users' trades, strategies, reflections, screenshots and CSV exports return not-found.
- Screenshot routes: reads return 404 to non-owners, responses are `Cache-Control: private, no-store`, bytes are served with `X-Content-Type-Options: nosniff`, and only PNG, JPEG or WebP are accepted, checked by file signature rather than name.
- State-changing routes (uploads, deletes, import) refuse requests whose Origin header does not match the host.
- Screenshot files are stored outside `public/` and `.next/`, under server-generated keys. Local storage only; no paid storage is active.
- CSV export and spreadsheet-unsafe text: cells beginning with `= + - @` or a tab are prefixed so spreadsheet apps do not run them as formulas.
- Admins have no route to private journals by design. No admin surface for journals exists.
