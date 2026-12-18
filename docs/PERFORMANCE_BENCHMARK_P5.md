# Journal performance benchmark (P5)

**Method.** `scripts/bench/journal-bench.ts` seeds SYNTHETIC closed trades for one synthetic user across two accounts, in the in-process PGlite test database only. It never connects to Neon or production. Each operation runs three times; the median is shown. Measured on the development Mac, Node 22.

**What the numbers are.** Server-side service time (database query plus calculation). They exclude browser rendering, network latency and hosted-Postgres round trips. In-process PGlite runs on a single core and is slower than hosted Postgres, so use these figures to compare changes, not to predict production.

## Results (milliseconds, median of 3)

| Operation | 100 | 1,000 | 5,000 | 10,000 |
|---|---|---|---|---|
| History, page 1, default sort | 4.1 | 4.4 | 12.2 | 21.0 |
| History, filtered (instrument and loss) | 1.9 | 3.5 | 4.2 | 6.1 |
| History, page 2 | 3.4 | 4.2 | 11.4 | 20.9 |
| Analytics: load all closed trades and compute statistics | 2.8 | 15.4 | 64.7 | 171 |
| Calendar, one month (after change) | 2.2 | 10.5 | 51.4 | 98.5 |
| Calendar, one month (before change) | 5.5 | 45.8 | 228 | 475 |
| CSV export, one account | 2.7 | 12.1 | 55.8 | 111.7 |

Seeding time is in the script output; it is not a journal operation.

## Query plans

The default history query (`user_id`, `status`, order by `closed_at desc, id desc`, limit 50) uses the `trades_user_idx` index and sorts the user's rows. At 10,000 trades it stays well under the tolerance for a trader's own history. A composite index on `(user_id, status, closed_at, id)` would avoid the sort; it is not added because the current figures are already low, and an index adds write cost and a migration. Revisit if the history page exceeds 100 ms at real volumes.

## Changes made from these results

1. **Timezone formatting.** Every trade built a new `Intl.DateTimeFormat`, validated the timezone and parsed its timestamp. Formatters are now cached per timezone and the instant is formatted directly. The analytics timings did not change beyond run-to-run noise (125 ms before, 171 ms after at 10,000 trades; three iterations each).
2. **Calendar loads one month.** It previously loaded every closed trade for the account and then filtered in memory. It now asks the database for the month plus one day either side, so timezone edges are included.

## Known limits

- Analytics loads every closed trade for the account, because the cumulative curve and drawdown need the full sequence. At 10,000 trades this is about 170 ms of server time. Fine for now; a materialised summary is the next step if accounts grow past this.
- The analytics curve draws one SVG path segment per close. At 10,000 points the browser cost of the SVG has not been measured in a real browser.
- Browser rendering and layout times were not measured at these sizes.
