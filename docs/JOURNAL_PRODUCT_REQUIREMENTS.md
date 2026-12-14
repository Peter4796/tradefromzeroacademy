# Journal product requirements

## Principle
Easy to record. Powerful to analyse. Free to use.

## Entry levels
1. **Quick log**: instrument, direction, net P&L, optional initial risk, optional plan adherence. Save without other fields.
2. **Detailed log**: prices, timestamps, stops, targets, size, contract size, costs, strategy, session, tags, screenshots.
3. **Reflection**: reasons, context, emotional state, mistakes, lessons. Never required to save.

## Acceptance criteria (formal)
- Typical returning user records a trade in roughly 10–20 seconds. **Not yet measured.**
- Five or fewer mandatory interactions for quick log. **Not yet measured** in the live journal.
- No mandatory fields beyond those the quick log lists.
- Remembered values stay visible and editable. Actual P&L, prices and screenshots are never reused silently.

## Current status (P1)
- **Implemented (demonstration only):** interactive quick log on /journal, live analytics (realized balance, KPIs, drawdown, risk, discipline by plan adherence, strategy, instrument, calendar, trade log). Nothing is stored; reloading resets.
- **Demonstration limits:** the sample account is fictional. Visitor entries are labelled "not saved".
- **Not implemented:** accounts, persistence, editing, screenshots, CSV import and export, strategies, reviews, deletion, data export, mobile usability testing.

## Privacy requirements (for P3+)
Owner-only access enforced on the server. No administrative browsing of individual journals. Export and account deletion.
