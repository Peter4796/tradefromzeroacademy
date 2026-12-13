# Payment architecture

**Status: planned (P6). No payment code exists. Live purchasing is not active.**

## Principles
- Checkout sessions are created server-side.
- Access is granted only from a verified webhook or server-side payment check, never from a return URL.
- Webhooks are signature-verified, and invalid signatures are rejected.
- Processing is idempotent: a duplicate event grants no duplicate entitlement.
- Refunds revoke entitlements through the same audited path.

## Open decisions (require verification, not assumption)
Provider selection for a Kenyan merchant selling USD products internationally: card acceptance, M-Pesa availability, merchant eligibility, settlement currency, fees, refund support, webhook reliability and digital-product compatibility. None has been verified yet.

Course pricing is not approved. The e-book price is USD 5.00.
