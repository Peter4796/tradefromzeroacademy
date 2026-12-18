# Founder decisions

Recorded from the founder's instructions. "Status" records whether the decision is final or still open.

| # | Decision | Status |
|---|---|---|
| 1 | The trading journal remains free to registered users. No purchase is required to use it. | Confirmed |
| 2 | The platform will not monetise broker referral incentives. | Confirmed |
| 3 | Clearly labelled fictional demonstration data is permitted on the public site. | Confirmed |
| 4 | The e-book price is USD 5.00. | Confirmed. Title, cover and manuscript still outstanding |
| 5 | The premium course price is undecided. The price stays configurable and purchasing stays inactive. | Open |
| 6 | The Free Academy structure (18 categories) is provisionally approved, subject to content review. | Provisional |
| 7 | The 12-module course architecture is provisionally approved. Individual lesson outlines and educational content require review before any lesson is published. | Provisional. Lesson structure in `src/content/curriculum.ts` and `docs/COURSE_CURRICULUM.md` |
| 8 | The founder profile must remain authentic. No invented credentials, trading results or track records may appear. | Standing rule |
| 9 | Legal documents (privacy policy, terms, risk disclosure) require review before public launch. | Standing rule. Currently drafts |
| 10 | The visual identity, palette, Inter and Newsreader typography, and design system are approved. The website architecture is kept. No major redesign. | Approved |

| 11 | The trading journal remains free to registered users. Its free status is restated for P2. | Confirmed |
| 12 | Fictional demonstration data is permitted, clearly labelled, and never presented as a real user's result or a real product. | Confirmed |
| 13 | Premium pricing for the course is still undecided. Premium content must add structure, depth, guided practice, assessment and resources. It must not withhold explanations to force purchase. | Open |
| 14 | P0 and P1 are approved as the foundation. P2 was authorised and stopped at its review checkpoint. P3 requires separate approval. | Confirmed |
| 15 | The six draft articles stay in draft or review until the founder approves each one. None is public. | Confirmed |
| 16 | Legal documents require review before launch. | Standing rule |

## Standing rules derived from these decisions
- Nothing on the site may present fictional data as a real result.
- The journal's free status must not be reversed without a new founder decision.
- No purchase flow may be activated while the price, content or legal review is open.


## P3 decisions (recorded 2026-12-15)

- **Neon.** Project `tradefromzeroacademy`, AWS Europe Central 1 (Frankfurt), PostgreSQL 18. Branches: production, development, test. The founder reports that the development and test connection strings are saved in `.env.local`. The production branch is not to be modified by this work.
- **Resend** is approved as the transactional email provider. The founder is configuring the sending domain and API credentials. Until then, no email is sent.
- **P4 does not begin** until the founder approves the completed P3 review package.
- No paid services were activated by this work. Plan tiers on Neon and Resend are the founder's to confirm.


## P3 completion (2026-12-17)

- Migrations are applied to the Neon development and test branches only. Production was not touched.
- Resend is **not** enabled. Sending needs `RESEND_API_KEY`, `EMAIL_FROM` and `EMAIL_DELIVERY=resend` (or `APP_ENV=production`), set by the founder.
- The P2 calculator and order book wording has been strengthened and a last-traded price added. Decisions still open for the founder: whether the wording is acceptable, whether same-user self-fills are an acceptable documented limitation, and whether the calculator presets should stay as examples.
- Neon plan tier and pricing are unverified (the pricing page could not be read). The founder should confirm the plan before any cost is relied on.
- **P4 does not begin** until the founder approves the P3 review package.


## Open decisions needed before P4 approval or launch (2026-12-18)

1. **Screenshot storage.** Local private storage is implemented and tested. A paid private bucket needs your approval, a provider choice, and credentials. Until then, screenshots live on the server's disk.
2. **Resend credentials and sending domain.** Still required before any email is sent.
3. **HSTS** value and preload decision, and the production verification run (see SECURITY_AND_PRIVACY).
4. **Development branch contents.** The Neon development branch already held 101 user rows before migration 0001. I did not create them in this phase and cannot confirm their origin. Please confirm they are test data, or tell me how to clean them.
5. **Multi-currency totals.** Not built. Needs a conversion source and a rule for the rate date.
6. **Production migration.** Migration 0001 has not been applied to production and needs your explicit approval.
