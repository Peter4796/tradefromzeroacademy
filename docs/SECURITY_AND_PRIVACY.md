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
