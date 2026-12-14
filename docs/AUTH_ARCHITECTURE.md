# Authentication architecture (P3)

## Decision

A small, first-party authentication layer built on Node's standard `crypto` module. It does not use Auth.js or a hosted identity service.

## Options considered

| Option | Assessment |
|---|---|
| **Auth.js (NextAuth) v5** | Strong for OAuth sign-in. At evaluation the v5 line was still labelled beta (not re-checked for this document). It does not provide email verification or password reset out of the box, so those would still be written here. Adds a library surface for a feature set this small. |
| **Hosted identity service** (managed sign-in, email verification and recovery as a service) | Fastest to operate, but adds a vendor, a recurring cost, and user records held outside the project database. Cost and data-location decisions are for the founder. Not adopted. |
| **Custom layer on Node `crypto`** (chosen) | Small, contained in `src/lib/auth/`. Uses only standard primitives: scrypt for passwords, 32 random bytes for tokens, SHA-256 for token storage. Low lock-in; sessions and tokens live in the project's own database, so they can be revoked and audited directly. Requires care and tests, which this phase provides. |

Rule followed: no custom cryptographic primitives. Every primitive is a standard library call, and the project only composes them.

## Mechanisms

- **Password hashing**: `crypto.scrypt`, N=16384, r=8, p=1, 16-byte random salt. Stored as `scrypt$N$r$p$salt$hash`. Verification compares with `timingSafeEqual`, and returns false for malformed stored values. Policy: 12 to 256 characters.
- **Unknown-email timing**: an unknown address still runs a verification against a dummy hash, so response time does not reveal whether an account exists.
- **Sessions**: a 32-byte random token is set in the `tfz_session` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` only when the site URL is https, `Path=/`). Only the SHA-256 of the token is stored in `sessions`. Lifetime 14 days; expired rows are removed when encountered; `last_seen_at` is updated at most daily.
- **Email verification**: a 32-byte token, stored hashed, valid 24 hours, single use. Issuing a new one invalidates earlier unused tokens for the same purpose.
- **Password reset**: a 32-byte token, stored hashed, valid 1 hour, single use. Successful reset revokes every session for the user. A weak new password is rejected before the token is consumed, so the link remains usable.
- **Enumeration resistance**: registration with an existing address returns the same success message and sends a notice to that address. Reset requests always return the same message.
- **Rate limiting**: `rate_limit_buckets`, one atomic upsert per attempt, fixed window.
  - Sign-in: 5 attempts per email per 15 minutes.
  - Registration: 5 per email per hour.
  - Reset: 5 per email per hour.
  - Limits are keyed by email only. Keying by IP needs trusted proxy configuration, which is not set up, so it is not claimed.
- **Account deletion**: requires the typed word `DELETE` and the current password. Removes the user and, by cascade, all owned records.
- **Authorisation**: `currentUser()` and `requireVerifiedUser()` run on the server in the workspace layout and in every action. Owner identity comes only from the session. Client-supplied IDs are checked for ownership in the service layer, and other users' records return the same not-found result as missing ones.

## Not yet covered (stated, not claimed)

- Real email delivery. Resend is approved and its HTTP sender is implemented (`src/lib/auth/email.ts`), but it is not enabled until the sending domain, `RESEND_API_KEY` and `EMAIL_FROM` are configured. Until then, messages are held in the outbox or, in production, sending fails closed with `EmailNotConfiguredError`.
- Multi-factor authentication, OAuth sign-in, passkeys.
- Session listing or per-device revocation UI. Only "sign out" and "reset password, which revokes all sessions" exist.
- Independent security review. Recommended before any public launch.
- Privacy-law compliance. No compliance claim is made.

## Where it lives

- `src/lib/auth/password.ts`, `tokens.ts`, `rate-limit.ts`, `email.ts`, `service.ts`, `session-cookie.ts`
- `src/app/actions/auth.ts` (sign-up, sign-in, sign-out, verification, reset, deletion)
- Tests: `src/lib/auth/service.test.ts` (20 tests on in-memory PGlite), `e2e/p3-workspace.spec.ts` (browser flows)
