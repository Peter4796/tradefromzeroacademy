# Infrastructure cost estimate (P3)

**Status: estimate, not a quote.** Resend and Vercel figures below were read from their official pricing pages on 2026-12-17. The Neon pricing page could not be read on that date (the request timed out on each attempt), so every Neon figure is **unverified** and comes only from earlier third-party summaries that conflict with each other. The application is not deployed, no paid plan has been changed, and no new paid service has been activated.

## Verification status

| Item | Official source | Status (2026-12-17) |
|---|---|---|
| Resend transactional email | https://resend.com/pricing | **Verified** from the page. |
| Vercel hosting (not yet chosen; not deployed) | https://vercel.com/pricing | **Verified** from the page. Figures are "starting at" rates. |
| Neon PostgreSQL (Frankfurt, PostgreSQL 18) | https://neon.com/pricing | **Not verified.** Page unreachable (timeout). Earlier summaries quoted $0.106 per CU-hour and $0.35 per GB-month storage, and conflicting fixed-fee plans. Do not rely on these until checked. |
| Backups, monitoring, attachment storage, domain | Not researched | **Not estimated.** |

### Verified figures

**Resend** (USD, excluding tax, billed monthly only):

- Free: $0 per month, 3,000 emails per month, 100 emails per day, 3 domains.
- Pro: $20 per month, 50,000 emails per month, overage $0.90 per 1,000 emails, 10 domains. A second listing labelled Pro at $35 per month covers 100,000 emails.
- Scale: from $90 per month (100,000 emails); larger tiers up to $1,150 per month (2,500,000 emails).
- Domain add-on: $20 per month for 100 more domains.

**Vercel** (USD, excluding VAT and other taxes):

- Pro: $20 per month, including a $20 usage credit. New Pro teams get a default on-demand budget of $200 per month, which can be customised.
- Additional developer seat: $20 per month. Viewer seats are unlimited and listed as custom.
- Fluid Active CPU: starting at $0.128 per hour. Provisioned memory: starting at $0.0106 per GB-hour. Function invocations: $0.60 per million.
- Hobby includes 4 Active CPU hours, 360 GB-hours of memory and 1 million invocations per month. Pro's Active CPU and memory are listed without an included allowance.

## Assumptions (estimates)

- A journal user records about 100 trades a year, at roughly 1 KB per trade including indexes: about 100 KB per user per year.
- Authentication email: about 2 messages per user over their lifetime (confirmation and occasional reset). No notification email is built yet.
- Development: one developer, free tiers only, no production traffic.
- "Users" means registered users. Active share, page views and function time are not yet measured, so the compute figures are rough.

## Scenarios (monthly, USD, estimates)

| Scenario | Database (Neon) | Email (Resend, verified) | Hosting (Vercel, verified rates) | Notes |
|---|---|---|---|---|
| Development (0 users) | Unverified; free tier expected | $0 (Free plan) | $0 (not deployed) | No production use. |
| 100 users | Unverified; likely small | $0 (about 200 messages in total over their lifetime, within the 3,000 monthly Free allowance) | About $20 (Pro, covered by its $20 credit at this load, if usage stays low) | Low traffic. |
| 1,000 users | Unverified; likely tens of dollars | $0 (Free allowance) at the stated assumptions; Pro $20 if monthly volume passes 3,000 | About $20–$60 | Modest active use assumed. |
| 10,000 users | Unverified; likely a few hundred dollars at most | $20 (Pro, 50,000 emails) | About $100–$400, driven by Active CPU hours | Compute usage is the largest uncertainty. |

The Vercel rows are estimates of usage applied to verified unit rates. They are not verified totals. Storage at these scales is small: 10,000 users at the assumed size is roughly 1 GB of data plus indexes.

## Not yet estimated

Neon backup and point-in-time restore: confirm the window on the chosen plan once the page is readable. Monitoring and error tracking. Attachment storage for trade screenshots (a P4 decision). Domain and DNS. Payment fees (commerce phase).

## What the founder should check

1. Read https://neon.com/pricing and replace the Neon row above with the current figures, plus the plan tier the project is on.
2. Decide whether attachments will be stored in the first public version. That decision changes the storage line.
3. Confirm the Vercel plan and seat count before any hosting decision. Nothing has been deployed.
