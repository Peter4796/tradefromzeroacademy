# P2 technical review: calculators and order book simulator

Date: 2026-12-17. Scope: the calculators in `src/lib/calculators` and `src/components/calculators`, and the order book simulator in `src/lib/orderbook` and `src/components/orderbook`. This is a technical review by the engineering team. It is **not** the founder's approval of P2. The founder's decision is recorded separately in `docs/FOUNDER_DECISIONS.md`.

## What was checked

| Area | Result |
|---|---|
| Position size (`position-size.ts`) | Arithmetic reviewed by hand. Lot size = planned risk ÷ loss per lot (distance × contract size + costs), rounded **down** to the lot increment. Below-minimum cases report the real risk of the smallest permitted lot instead of a rounded-up figure. Tests cover the reference values. |
| Risk-to-reward and breakeven win rate (`trade-math.ts`) | Breakeven = 1 ÷ (1 + R), before costs. Checked against hand-derived values in the unit tests. Long and short direction rules are rejected with a reason, not a number. |
| Expectancy | Win rate × average win − (1 − win rate) × average loss. Expectancy in R divides by the average initial risk, and is `null` when no risk is given. |
| Drawdown recovery | Gain needed = d ÷ (1 − d). A 100% drawdown is rejected, since no gain recovers it. |
| Losing-streak probability | Exact probability of at least one run of the given length in N independent trades. Unit tests assert hand-derived values, e.g. 3 trades at 50% with a run of 2 gives 3/8 = 0.375, because 5 of the 8 sequences contain no two losses in a row. It is a probability model, not money, so it uses plain numbers as documented. |
| Streak loss | Compounded loss = 1 − (1 − r)ⁿ. |
| Money arithmetic | All calculator money uses decimal.js through `parseMoney`. No binary-float money arithmetic was found. |
| Unknown values | Empty fields are treated as absent and reported as an error. Missing values are never filled with 0. |
| Order book engine (`engine.ts`) | Price-time priority, partial fills, resting limit orders, market orders that do not rest, cancellation, and the average fill price are implemented and tested. |
| Last traded price | **Added in this review.** It was missing from the simulator. It shows the price of the most recent fill in the session, or "none yet". Hand-derived test: a market buy of 12 against 10 at 100 and 5 at 101 has last fill 101. |
| Wording | **Strengthened in this review.** The simulator now says it is a simplified, exchange-style book with one price ladder. It is not connected to any exchange or broker, places no real orders, and is not the complete gold or foreign exchange market. |

## Known limitations (stated, not hidden)

- **No self-trade prevention.** An incoming order of the user can fill the user's own resting order. The fill is labelled "your resting order". The engine's header now documents this.
- No fees, minimum tick size, hidden or iceberg orders, or order expiry.
- The book is a single ladder of prices. It is not a multi-venue market.
- Calculator presets (contract size, minimum lot and increment for gold) are examples only. The interface says that each value must be replaced with the user's broker's specification. No broker's values are built in.

## Test evidence

- `npx vitest run src/lib/orderbook src/lib/calculators`: 64 tests passed, including the two new last-trade tests.
- `npm run check` (2026-12-17, after all P3 changes): 254 unit tests passed, 8 Neon-only tests skipped by design, and 196 end-to-end runs passed.

## Open items for the founder

- Confirm the wording on the simulator's scope and limitations is acceptable.
- Confirm that a same-user self-fill is acceptable as a documented limitation, or ask for self-trade prevention before the order book is used in a course.
- Confirm the calculator presets are correct as examples, or ask for them to be removed before publication.
