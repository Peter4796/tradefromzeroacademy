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
