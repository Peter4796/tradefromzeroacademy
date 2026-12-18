# Screenshot storage: production plan (P5)

**Status: planned, not activated.** No Vercel Blob store exists, no credentials were requested or stored, and no paid service has been enabled. The local private store remains the only storage. Activation needs founder approval after the configuration and costs below are reviewed.

## What exists today

- `LocalAttachmentStore` writes to `ATTACHMENT_DIR` (default `.local/attachments`, git-ignored). It refuses roots inside `public/` or `.next/`, validates keys against a strict UUID pattern, and writes with the `wx` flag so an existing file is never overwritten.
- `MemoryAttachmentStore` is used in tests.
- Checks on upload: 5 MiB maximum, 6 screenshots per trade, magic-byte detection (PNG, JPEG, WebP only), and the same-origin check.
- Delivery is owner-checked on the server, with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.
- Deletion: removing a screenshot deletes its row and then its file. Deleting a trade returns its storage keys and removes them. **Deleting an account now purges the owner's files before the rows are removed** (commit `bf6c6b1`); if a file cannot be removed the account is kept.

## Requirements for a Vercel Blob adapter

1. **Private by default.** Every upload uses `access: "private"`. Public access is never used for screenshots.
2. **Server-side ownership.** The key already begins with the owner's UUID. Reads and deletes still go through the owner check in the application, never a bare URL.
3. **No overwrite.** Keep `allowOverwrite` off (the documented default), so a key can never replace another file.
4. **Server-mediated delivery.** The browser fetches through the application route. Do not expose blob URLs, and do not let the CDN cache private responses (the Vercel documentation says to use `Cache-Control: private`).
5. **Credentials.** Prefer OIDC (`VERCEL_OIDC_TOKEN`) on Vercel, which rotates automatically. A static `BLOB_READ_WRITE_TOKEN` is only for runs outside Vercel and must never be committed.
6. **Deletion.** Delete the blob with the same key when the row is deleted. Account deletion purges every owned key first (already implemented against the store interface).
7. **Orphan cleanup.** A periodic job lists keys by owner prefix and deletes any key with no matching row. It must run only after a grace period, so an upload between the file write and the row insert is not removed. Not built yet.
8. **Quotas.** Per-user byte quota enforced in the upload service against a stored total, configurable with an environment variable. Not built yet.

## Configuration required before activation (founder action)

- A Vercel project with a Blob store created with `--access private` (`vercel blob create-store <name> --access private`), in a region close to the database.
- Environment variables in the Vercel environment only (never in source control): OIDC is preferred; otherwise `BLOB_READ_WRITE_TOKEN`.
- `ATTACHMENT_STORE=blob` (to be introduced with the adapter) and per-user quota variables.

## Cost estimate (to be verified on the live price page)

- Vendor documentation indicates a storage rate of about **$0.023 per GB-month**, with prices that vary by region. The Hobby plan includes **1 GB** of storage and a data-transfer allowance; Pro is usage-based. Confirm these on the live pricing page before any decision.
- Worst case: 5 MiB per screenshot × 6 per trade. A trader with 1,000 trades at the maximum would hold about 30 GB, which costs roughly $0.70 per month at the quoted rate; typical compressed screenshots are far smaller. Data transfer depends on how often images are viewed and is the more variable cost.
- The Neon free plan and the Blob free allowance together cover development and early testing. The founder has said to remain on the Neon free plan; Blob activation needs its own approval.

Sources consulted: Vercel Blob private storage and usage-and-pricing documentation (vercel.com/docs/vercel-blob), Vercel Blob general availability changelog. Prices must be re-checked on the live pages at activation time.

## Not done in P5

- No `@vercel/blob` dependency has been added and no adapter code has been written. Writing one now would need a package decision and tests against a real store, which requires the credentials above.
- Orphan cleanup and per-user quotas are designed but not implemented.
