# Development database: origin of 101 user records and cleanup proposal

Status: **proposal only. Nothing has been deleted.** Requires your explicit approval before any statement is run.
Investigated 2026-12-18 with read-only queries against the development branch (host `ep-wild-waterfall-bg58hqqw-pooler`). No addresses are reproduced here.

## Findings

| Check | Result |
|---|---|
| Users | 101 |
| Email domain | All 101 use `example.com`, a reserved domain that cannot be a real person's mailbox |
| Address pattern | 99 start with `e2e-` (created by the Playwright end-to-end suite). 1 starts with `debug-` and 1 with `shots-` (created by scratch scripts in the same session) |
| Creation window | 2026-12-14 22:28 to 22:45 UTC, about 17 minutes, consistent with automated test runs |
| Verified / unverified | 77 verified, 24 unverified (both produced by the suite's verification and negative-path tests) |
| Owned accounts | 19 trading accounts belong to 19 of these users |
| Journal trades | 0 |
| Sessions | 82; the most recent session is 22:45 UTC on 14 December. No activity since |
| Other tables | Earlier-phase tables (courses, orders, payments, products, admin audit events) are present; this review did not inspect their rows |

**Conclusion.** The 101 records are synthetic. They were created by the automated end-to-end and debug runs during P3. No real person's record appears in them.

## Proposed cleanup (not executed)

Run only after you approve. Run against the **development** branch only. Never against production.

1. **Preview** (read-only). Expect exactly 101 users:
   ```sql
   select count(*) from users
   where email like '%@example.com'
     and created_at >= '2026-12-14 22:00 UTC' and created_at < '2026-12-14 23:00 UTC';
   ```
2. **Guard.** Confirm the same query returns 101 and that no user outside this set has `example.com`. If the counts differ, stop.
3. **Delete** inside one transaction, cascading to owned records through existing foreign keys:
   ```sql
   begin;
   delete from users
   where email like '%@example.com'
     and created_at >= '2026-12-14 22:00 UTC' and created_at < '2026-12-14 23:00 UTC';
   -- expect 101 rows; if not, rollback
   commit;
   ```
4. **Verify.** Re-run the counts for users, trading accounts and sessions. Expect 0 remaining for the pattern.

**Storage cleanup.** Attachments are referenced in the database, but screenshot files for these users are not expected to exist in the development environment. The account-deletion path in P5 removes stored files; for this cleanup, check `trade_attachments` for these users first. Expect 0 rows, since the journal trades count is 0.

**Rollback.** Before step 3, take a branch snapshot or restore point in the Neon console. A snapshot is cheap on the free plan; confirm the free-plan restore-point availability first.

**Approval needed:** yes. Reply "approve cleanup" to authorize the statements above.
