# Database schema

**Status: planned (P3). Not yet implemented.** No database exists in the current build.

## Planned entities
Users, profiles, authentication records, user preferences, educational categories and content metadata, courses, modules, lessons, enrollments, lesson progress, quiz attempts, products, orders, payments, entitlements, download records, trading accounts, account transactions (deposits and withdrawals), strategies, strategy versions, checklist items, trades, trade attachments, trade tags, checklist responses, reflections, weekly and monthly reviews, import records, newsletter subscribers, and administrative audit events.

## Financial relationships to enforce
- Monetary columns use `numeric(18,4)` or similar fixed precision. Never floating point.
- Trade status is one of open, closed or cancelled. Only closed trades affect realized metrics.
- Deposits and withdrawals are account transactions, never trade P&L.
- Strategy checklist responses reference the strategy version in force at the time.
- Demonstration data lives in a separate, clearly flagged account type and never mixes with real user records.

## Deletion
Journal records are deleted with their owning account. Audit records are retained as configured in the privacy policy (to be finalised).
