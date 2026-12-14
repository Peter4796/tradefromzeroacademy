# Infrastructure cost estimate (P3)

**Status: estimate, not a quote.** Vendor prices below were read from search-result summaries on 2026-12-15, not from the vendor pricing pages themselves. Sources disagree on several figures. Every price must be re-checked on the vendor's own page before a budget decision. Nothing here activates a paid plan, and no plan change has been made on the founder's behalf.

## Verification status of each price

| Item | Source used | Status |
|---|---|---|
| Neon PostgreSQL (Frankfurt, PostgreSQL 18) | Summaries of neon.com pricing and docs | **Unverified.** Usage model: compute per CU-hour plus storage per GB-month. Reported figures: $0.106/CU-hour (Launch), $0.222/CU-hour (Scale), $0.35/GB-month storage. Older neon.tech pages show fixed monthly plans, which conflict. |
| Resend transactional email | Summaries of resend.com pricing | **Unverified.** Reported: free tier 3,000 emails per month, 100 per day, and one or three domains (sources differ). Pro around $20/month for 50,000 emails. |
| Vercel hosting (not yet chosen; the app is not deployed) | Summaries of vercel.com pricing | **Unverified and conflicting.** Pro seat around $20/month; Fluid Active CPU "from" $0.128 per hour; provisioned memory $0.0106 per GB-hour. Sources disagree on whether Pro includes an Active CPU allowance. |
| Backups, monitoring, object storage for attachments, transactional-email domain, bandwidth | Not researched | **Not estimated.** Shown as open items. |

## Assumptions (estimates)

- A journal user records about 100 trades a year, at roughly 1 KB per trade including indexes. That is about 100 KB per user per year.
- Authentication email: about 2 messages per user over their lifetime (confirmation and occasional reset). Notification email is not yet built.
- Development: one developer, free tiers only, no production traffic.
- Users here means registered users. Active share, page views and function time are not yet measured, so the compute lines are rough.

## Scenarios (monthly, USD, estimates)

| Scenario | Database (Neon) | Email (Resend) | Hosting (Vercel, if used) | Notes |
|---|---|---|---|---|
| Development (0 users) | Free tier expected to cover it, to be confirmed | $0 (free tier) | $0 (not deployed) | No production use yet. |
| 100 users | ~$0–$15 | $0 (about 200 messages in total across the lifetime of 100 users, well inside the free allowance if its limits hold) | ~$0–$20 | Low traffic. |
| 1,000 users | ~$15–$60 | $0–$20 (depends on the free limits) | ~$20–$60 | Assumes modest active use. |
| 10,000 users | ~$80–$300 | ~$20 (Pro tier, if the reported allowance holds) | ~$100–$400 | Compute usage is the largest uncertainty. |

Storage is small at these scales. 10,000 users at the assumed size is roughly 1 GB of data plus indexes, so storage is likely under $1 a month at the reported rate. Compute and hosting dominate.

## Not yet estimated

Backups and point-in-time recovery (confirm what the chosen Neon plan includes); monitoring and error tracking; attachment storage for trade screenshots, which is a P4 decision; domain and DNS; payment fees, which belong to the commerce phase.

## What the founder should check before relying on this

1. Open neon.com/pricing, resend.com/pricing and vercel.com/pricing and replace the reported figures with the current ones.
2. Confirm which Neon plan the project is on. This is not known from the code.
3. Decide whether attachments will be stored at all in the first public version. That decision changes the storage line.
