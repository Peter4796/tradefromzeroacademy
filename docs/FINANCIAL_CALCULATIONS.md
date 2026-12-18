# Financial calculations

Implementation: `src/lib/finance/trade-metrics.ts`. Tests: `trade-metrics.test.ts` (26 tests, with hand-derived reference values).

## Conventions
- Arithmetic: decimal.js, precision 40, round half up.
- Net P&L is the broker-reported or user-entered value **after** costs. Fees are not deducted again.
- Outcome: win if net P&L > 0, loss if < 0, breakeven if exactly 0.
- Unknown risk is `null`. Zero or negative risk is treated as unknown.

## Metrics
| Metric | Definition | Null when |
|---|---|---|
| Win rate | wins ÷ all closed trades (breakevens included in the denominator) | no trades |
| Gross profit / loss | sum of winning P&L / sum of |losing P&L| | — |
| Profit factor | gross profit ÷ gross loss | no losing trades |
| Monetary expectancy | net P&L ÷ closed trades (equals average P&L per trade) | no trades |
| Average win / loss | gross profit ÷ wins / −gross loss ÷ losses | no such trades |
| R-multiple | net P&L ÷ initial risk | risk unknown or ≤ 0 |
| Average R | mean R over trades with valid risk only | no eligible trades |
| Max realized drawdown | largest peak-to-trough fall in realized balance (start + cumulative closed P&L) | — |
| Streaks | consecutive wins or losses; a breakeven ends both | — |

## Drawdown
Realized drawdown is not equity drawdown. Deposits and withdrawals must be excluded from the series by the caller. Percentage drawdown is measured against the peak it fell from.

## Verified examples (automated)
Reference series: P&L +100, −50, +200, −100, 0 with risks 50, 50, 100, 100, unknown.
Expected: win rate 0.4, profit factor 2, expectancy 30, average R 0.5 over 4 trades. These match the test suite.

## Not yet covered
Multi-currency conversion, partial exits, open-trade valuation, equity curves with floating P&L, and statistical significance. These belong to later phases and must be documented before they are built.

## Journal analytics (P1 additions)
Implemented in `src/lib/journal/analytics.ts`. Tested in `analytics.test.ts`.

- **Risk percentage:** initial risk ÷ **starting balance** × 100. Against the starting balance, not the balance at each trade. Per-trade balance is a P4 refinement and must be documented when built.
- **Average risk per trade:** mean of known risk percentages. Trades with unknown risk are excluded and counted separately.
- **Plan adherence rate:** followed ÷ assessed trades. Not-assessed trades are excluded from the denominator.
- **Adherence, strategy and instrument groups:** each group uses the same summary definitions as the whole journal (win rate, average R over trades with known risk, net P&L).
- **Calendar:** daily net P&L keyed by UTC date. Shows the month of the latest trade.
- **Ordering:** trades are sorted by close time, then id, so the curve and drawdown are deterministic.

## P2 corrections (2026-12-14)

**Drawdown.** The maximum monetary drawdown and the maximum percentage drawdown are computed independently. The percentage is the largest fall from a running peak, expressed as a share of that peak. When there is no fall, the percentage is 0%. When the starting balance is zero or negative, or cannot be read, the percentage is `null`, never `0`. Hand-derived example: start 1000, P&L [900, −950, 5000, −2000]. The balance path is 1900, 950, 5950, 3950. The largest monetary drawdown is 2000 (from the peak of 5950 to 3950). The largest percentage drawdown is 50%, from the earlier fall of 950 off the peak of 1900. The two maxima occur at different points, so they are reported separately and never combined. Unit tests in `src/lib/finance/trade-metrics.test.ts` cover the independent calculation.

**Account balance and cash flows.** Deposits and withdrawals move the real account balance but are not trading performance, so drawdown uses trade P&L only. Hand-derived example (`src/lib/finance/account-timeline.test.ts`), starting balance 1000: trade +200 gives 1200; deposit 500 gives 1700; trade −300 gives 1400; withdrawal 100 gives 1300. The real balance path is those values. Performance is 1000 → 1200 → 900, so the drawdown is 300 from the peak of 1200, which is 25%. Counting the deposit would wrongly give 17.6%.

**Calendar days.** A trade is assigned to the calendar day of its close time in the chosen IANA timezone, using `Intl`. The default is UTC. An invalid timezone falls back to UTC and the result reports the zone it used. Invalid dates are excluded and listed with the reason `invalid_date`. Records with a missing amount are excluded with `missing_amount`. Excluded records never affect totals.

**Risk basis.** Risk percentages are normalised to the starting balance. They are labelled `basis: "starting_balance"` and shown as "normalised, not historical risk". Risk percentages are never computed from the balance at entry in this version, because the balance at entry is not stored. Trades with unknown risk are counted in `unknownRiskTrades` and never produce an R-multiple.

**Charts.** Balance charts use a stepped line (`stepAfter`). Smoothed curves are not used, because they imply values between recorded points.

## Calculators (P2)

All calculator formulas run through decimal arithmetic and are tested against hand-derived values in `src/lib/calculators/calculators.test.ts`. Each calculator states its formula and limits on the page.

- **Position size (gold and general).** Loss per lot = stop distance × contract size + cost per lot. Lots = intended risk ÷ loss per lot, rounded **down** to the broker increment. The intended risk is either a currency amount or balance × percentage. Stop distance is the absolute difference between entry and stop. Broker specifications (contract size, minimum lot, increment) are user inputs and are never built in. If the smallest permitted size would risk more than the intended amount, the trade is refused and the shortfall is shown. A separate stress estimate shows the loss if price moves a further slippage allowance beyond the stop: lots × (distance + slippage) × contract size + cost. Real losses can exceed the planned risk because of slippage and gaps, and the page says so.
- **Risk-to-reward.** Reward ÷ risk, with the breakeven win rate before costs = 1 ÷ (1 + R). For a long trade the stop must be below the entry and the target above it. Reference: entry 100, stop 95, target 115 gives 1 : 3 and a breakeven of 25.0%.
- **Expectancy.** Expectancy per trade = win rate × average win − (1 − win rate) × average loss, with the average loss as a positive amount. Expectancy in R = expectancy ÷ average initial risk. If no initial risk is entered, R is shown as unknown, never 0. Reference (the default inputs on the page): win rate 40%, average win 300, average loss 100 gives 0.4 × 300 − 0.6 × 100 = 60.00 per trade. With average initial risk 100, that is 0.600 R per trade. Enter results after costs.
- **Drawdown recovery.** Gain needed = 1 ÷ (1 − drawdown) − 1. A 50% drawdown needs a 100% gain. A 100% drawdown is refused, because nothing remains to recover.
- **Losing-streak simulator.** Probability of at least one run of k losses in n independent trades, computed with a run-length recurrence. Balance lost by k consecutive losses at risk r per trade, compounding, = 1 − (1 − r)^k. Assumes independent trades with a fixed win rate. It does not model dependence, regime changes, or a changing edge.

## Order book simulator (P2)

The simulator matches orders using price-time priority (first in, first served within a price level). It is an educational model of one small book. It is not the market, and it is not connected to any exchange or broker. It places no real orders.

## P3 money model (2026-12-15)

Stored money is `numeric(20,4)`; prices are `numeric(20,8)`. Arithmetic uses decimal.js. Display rounds half away from zero, for presentation only, and the stored value is never rounded.

- **Cash balance** = starting balance + sum of deposits − sum of withdrawals (`cashBalance` in `src/lib/accounts/service.ts`). It contains no trading profit.
- **Deposits and withdrawals** are separate records with positive amounts. A withdrawal reduces the balance; a negative balance is not produced by the cash-flow form, which records no overdraft.
- **Per-account currency.** Amounts are never summed across currencies. Each account displays only in its own currency.
- **Unknown values are null.** A missing default risk is stored as null and is never treated as zero. Unknown initial risk never yields an R-multiple.
- **Realised balance and live equity** are separate concepts. P3 stores only the realised cash balance. In P4, live equity will add open-trade results, and realised performance will be recorded by closed trades. Realised performance and cash flows meet only in the balance calculation, and the P4 design must state this explicitly before trades are persisted.

Reference values: a starting balance of 10,000 with a deposit of 250.50 gives a cash balance of 10,250.50 (`src/lib/format-decimal.test.ts` and `src/lib/accounts/service.test.ts`).

## Calculator review (2026-12-17)

The P2 calculators were reviewed for formula correctness, decimal use and unknown-value handling. See `docs/P2_CALCULATOR_ORDERBOOK_REVIEW.md`. No formula changed. The streak probability uses plain numbers by design, because it is a probability and not money.


## Trading journal formulas (P4, 2026-12-18)

All money uses decimal.js. Stored money is numeric(20,4). Unknown values are null.

- **Net P&L.** Entered net is stored as typed. Computed net, used only when net is blank, is gross − commission − fees + swap. Swap is signed. Costs are never subtracted from an entered net.
- **Outcome.** Win: net > 0. Loss: net < 0. Breakeven: net = 0. Win rate = wins ÷ closed trades, so breakevens count in the denominator and not as wins. Null when there are no trades.
- **Profit factor** = gross profit ÷ gross loss (absolute). Null when there is no losing trade.
- **Expectancy per trade** = net P&L total ÷ closed trades. Null when there are no trades.
- **Average win / average loss** are means over winners and losers. Null when the group is empty.
- **R-multiple** = net P&L ÷ planned risk, only for trades with planned risk > 0. Trades without it are excluded from R metrics and counted separately. Average R is null when none qualify.
- **Closed-trade drawdown** = largest fall from a prior peak in the cumulative closed net P&L curve. Null without a starting balance. Not intraday, not mark-to-market.
- **Streaks** count consecutive wins and losses in closing order. Breakevens end either streak.
- **Account balance** = starting balance + closed net P&L + deposits − withdrawals, in order of time. Cash flows are never counted as trading profit.
- **Calendar.** Trades are grouped by closing date in the display timezone. Monday-first weeks. Days outside the month are not counted.
- **Sample size.** A breakdown group with fewer than 30 trades is marked as a small sample. Small samples are never presented as evidence of an edge.

## Audit notes (P5, 2026-12-18)

An independent audit (`src/lib/journal/financial-audit.test.ts`, 24 tests) checks every formula above against values derived by hand, including winners and losers, breakevens, empty and one-sided accounts, cash flows, negative balances, costs, R-multiples, both drawdown measures, calendar boundaries across timezones, streaks, decimal precision, and small samples. All pass.

**Tie ordering.** Trades that close at the same instant are ordered by identifier, which is deterministic but arbitrary. Totals, win rate, expectancy and profit factor do not depend on the order. Path-dependent results (drawdown and streaks) can differ for same-instant closes. Avoid entering such trades as identical times; the importer and the form do not guard against it.

**Percentage drawdown** is measured on the balance (starting balance plus closed P&L), so it depends on the starting balance. Without one it is unknown.
