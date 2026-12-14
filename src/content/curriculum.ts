/**
 * Premium course lesson structure. The 12 modules are retained from the blueprint (see course.ts).
 * Lesson outlines are PROPOSALS for founder review. No lesson content has been written or approved.
 *
 * Principles applied:
 * - Market mechanics (exchanges, dealers, orders, costs, execution) come before chart reading.
 * - Risk arithmetic and a trading journal begin in Module 1 and Module 3, not in the final modules.
 * - ICT and Smart Money Concepts are examined critically in Module 8. Observable price behaviour is
 *   distinguished from unverified explanations of institutional intent.
 */

export type Assessment = "quiz" | "worked calculation" | "journal entry" | "written reflection" | "simulator task" | "case analysis";

export interface Lesson {
  id: string;
  module: number;
  title: string;
  objectives: string[];
  exercise: string;
  minutes: number;
  assessment: Assessment;
  /** Lesson IDs that should be completed first. */
  prerequisites: string[];
}

export const LESSONS: Lesson[] = [
  // Module 1: Financial market foundations
  { id: "M01-L01", module: 1, title: "What is traded, and why markets exist", objectives: ["Define a financial instrument and a market.", "Name the main participant types and their purposes."], exercise: "List five instruments and classify each by who issues it and why people trade it.", minutes: 25, assessment: "quiz", prerequisites: [] },
  { id: "M01-L02", module: 1, title: "Exchanges, OTC and dealer-quoted markets", objectives: ["Compare order-driven exchanges, over-the-counter markets and dealer-quoted markets.", "Explain why visibility of prices differs between them."], exercise: "For one instrument, identify where it trades and what price information is public.", minutes: 30, assessment: "written reflection", prerequisites: ["M01-L01"] },
  { id: "M01-L03", module: 1, title: "Market makers, dealers and liquidity providers", objectives: ["Explain how dealers earn the spread and carry inventory risk.", "Explain why liquidity can disappear in stressed conditions."], exercise: "Describe the inventory a dealer holds after buying 100 units at the bid and what happens if the price falls.", minutes: 30, assessment: "case analysis", prerequisites: ["M01-L02"] },
  { id: "M01-L04", module: 1, title: "Starting your trading journal on day one", objectives: ["Set up a journal with the minimum useful fields.", "Record a practice entry before any result is known."], exercise: "Create the journal and enter three demonstration trades with plan, risk and outcome. Do not edit them afterwards.", minutes: 40, assessment: "journal entry", prerequisites: ["M01-L01"] },

  // Module 2: Trading instruments and execution
  { id: "M02-L01", module: 2, title: "Bid, ask and the spread", objectives: ["Calculate the round-trip cost of crossing the spread.", "Explain why quoted prices differ between venues."], exercise: "Given bid 99.90 and ask 100.00, calculate the loss on 250 units bought and sold immediately.", minutes: 25, assessment: "worked calculation", prerequisites: ["M01-L02"] },
  { id: "M02-L02", module: 2, title: "Market, limit and stop orders", objectives: ["Describe how each order type fills.", "Explain why a stop does not guarantee its exit price."], exercise: "Using a simulator scenario, place each order type and record the fill and the reason.", minutes: 40, assessment: "simulator task", prerequisites: ["M02-L01"] },
  { id: "M02-L03", module: 2, title: "Spreads, commissions, financing and slippage", objectives: ["Calculate the net result of a trade after all costs.", "Explain why slippage is usually adverse for stop orders."], exercise: "Compute the net result of a 100-unit trade with commission, financing and a 0.05 slippage on exit.", minutes: 35, assessment: "worked calculation", prerequisites: ["M02-L02"] },
  { id: "M02-L04", module: 2, title: "Broker execution models and conflicts of interest", objectives: ["Distinguish agency execution, principal dealing and internalisation.", "Identify where a broker's revenue may conflict with the client's interest."], exercise: "Read a broker's published execution policy and summarise how it earns revenue and how orders are routed.", minutes: 40, assessment: "case analysis", prerequisites: ["M02-L03"] },
  { id: "M02-L05", module: 2, title: "Spot FX, CFDs, futures and gold: the same exposure, different contracts", objectives: ["Explain how spot FX, CFDs and futures differ in counterparty and settlement.", "Compare gold futures with retail gold CFDs on cost, expiry and counterparty."], exercise: "Write a one-page comparison of gold futures and a gold CFD for a holder who intends to keep a position for three months.", minutes: 45, assessment: "written reflection", prerequisites: ["M02-L04"] },

  // Module 3: Trading mathematics and risk
  { id: "M03-L01", module: 3, title: "Leverage, margin and liquidation", objectives: ["Calculate notional value, equity and margin.", "Find the price at which a leveraged position reaches a maintenance level."], exercise: "Using the worked example, find the liquidation level for a maintenance margin of 10%.", minutes: 40, assessment: "worked calculation", prerequisites: ["M02-L05"] },
  { id: "M03-L02", module: 3, title: "Position sizing from a risk budget", objectives: ["Size a position from balance, risk and stop distance.", "Round down to the permitted increment and apply the minimum-size rule."], exercise: "Size five trades using the position size calculator and check each against your hand calculation.", minutes: 40, assessment: "worked calculation", prerequisites: ["M03-L01"] },
  { id: "M03-L03", module: 3, title: "Risk-to-reward and breakeven win rate", objectives: ["Compute reward-to-risk and the breakeven win rate.", "Explain why a high ratio does not imply a profitable plan."], exercise: "For three planned trades, compute the ratio and the breakeven rate, then record the expected outcome.", minutes: 30, assessment: "worked calculation", prerequisites: ["M03-L02"] },
  { id: "M03-L04", module: 3, title: "Probability, independence and streaks", objectives: ["Explain independence and why it is an assumption.", "Calculate the probability of a losing run under a stated win rate."], exercise: "Use the streak simulator to find the probability of a five-loss run in 30 trades at a 45% win rate.", minutes: 35, assessment: "simulator task", prerequisites: ["M03-L03"] },
  { id: "M03-L05", module: 3, title: "Expectancy, drawdown and recovery", objectives: ["Calculate expectancy in currency and in R.", "Calculate the gain needed to recover from a drawdown."], exercise: "From a journal sample of 20 trades, compute expectancy and the largest drawdown, and state the sample uncertainty.", minutes: 45, assessment: "journal entry", prerequisites: ["M03-L04", "M01-L04"] },

  // Module 4: Chart literacy
  { id: "M04-L01", module: 4, title: "Candlesticks: what they record and omit", objectives: ["Describe open, high, low and close.", "Explain what a candle does not show."], exercise: "Describe ten candles in one chart without using the words 'bullish' or 'bearish'.", minutes: 25, assessment: "quiz", prerequisites: ["M02-L01"] },
  { id: "M04-L02", module: 4, title: "Timeframes and sampling", objectives: ["Explain how the timeframe changes what a chart shows.", "Recognise that the same price series can look different at different timeframes."], exercise: "Plot one instrument at three timeframes and list what each view hides.", minutes: 30, assessment: "written reflection", prerequisites: ["M04-L01"] },
  { id: "M04-L03", module: 4, title: "Volatility and why ranges change", objectives: ["Measure volatility from a price series.", "Explain how volatility affects position size and stop distance."], exercise: "Compute the average true range over 14 candles for one instrument and set a stop at a multiple of it.", minutes: 35, assessment: "worked calculation", prerequisites: ["M04-L02", "M03-L02"] },

  // Module 5: Market structure
  { id: "M05-L01", module: 5, title: "Swings, trends and ranges as descriptions", objectives: ["Define a swing high and swing low, and the rules used to identify them.", "Describe a trend and a range without predicting either."], exercise: "Label swings on three charts using a written rule, then test whether two people applying the rule agree.", minutes: 40, assessment: "case analysis", prerequisites: ["M04-L03"] },
  { id: "M05-L02", module: 5, title: "Structural breaks and false breaks", objectives: ["Define a break of structure with a stated rule.", "Explain why false breaks are common and how to count them."], exercise: "Record every break on 50 candles and count how many continued after two candles.", minutes: 40, assessment: "simulator task", prerequisites: ["M05-L01"] },
  { id: "M05-L03", module: 5, title: "Context and the limits of pattern reading", objectives: ["Explain why a pattern is not a forecast.", "State what evidence would count against a pattern."], exercise: "Write a falsifiable statement about one pattern and the observation that would refute it.", minutes: 30, assessment: "written reflection", prerequisites: ["M05-L02"] },

  // Module 6: Market microstructure
  { id: "M06-L01", module: 6, title: "Order books and market depth", objectives: ["Read bid and ask levels, sizes and cumulative depth.", "Explain why displayed depth is not the whole market."], exercise: "Use the order book simulator to compare the average fill of a 15-unit order in a thin book and a deep book.", minutes: 40, assessment: "simulator task", prerequisites: ["M03-L02", "M02-L02"] },
  { id: "M06-L02", module: 6, title: "Aggressive and passive orders", objectives: ["Distinguish orders that take liquidity from orders that provide it.", "Explain queue priority within a price level."], exercise: "Place a passive limit order behind existing interest in the simulator and record when it fills.", minutes: 35, assessment: "simulator task", prerequisites: ["M06-L01"] },
  { id: "M06-L03", module: 6, title: "Cancellations and liquidity replenishment", objectives: ["Explain why displayed interest can disappear before it is traded.", "Distinguish replenishment from genuine new interest."], exercise: "Simulate a level being consumed and replenished and describe what changed in the spread.", minutes: 30, assessment: "simulator task", prerequisites: ["M06-L02"] },
  { id: "M06-L04", module: 6, title: "Price impact: why some moves are fast and others gradual", objectives: ["Explain how order size relative to depth determines impact.", "Give two explanations for a fast move, and state the evidence that would distinguish them."], exercise: "Compare a market order of equal size in thin and deep books, and write an explanation for the difference.", minutes: 45, assessment: "case analysis", prerequisites: ["M06-L03"] },

  // Module 7: Institutional execution
  { id: "M07-L01", module: 7, title: "Why large orders are split", objectives: ["Explain how order size affects execution cost.", "Describe the trade-off between speed and impact."], exercise: "Compare executing 10,000 units in one order against ten orders of 1,000, using a stated impact assumption.", minutes: 35, assessment: "worked calculation", prerequisites: ["M06-L04"] },
  { id: "M07-L02", module: 7, title: "Execution objectives and benchmarks", objectives: ["Define arrival price, volume-weighted average price and implementation shortfall.", "Explain why a benchmark can be met while the outcome is poor."], exercise: "Calculate implementation shortfall for a stated sequence of fills against the arrival price.", minutes: 40, assessment: "worked calculation", prerequisites: ["M07-L01"] },
  { id: "M07-L03", module: 7, title: "Institutional constraints and what they mean for retail traders", objectives: ["Identify mandates, liquidity needs and regulatory limits that shape institutional behaviour.", "State which conclusions do not transfer to a retail account."], exercise: "Write a short note listing three institutional constraints and what each implies, and what it does not imply, for your own trading.", minutes: 35, assessment: "written reflection", prerequisites: ["M07-L02"] },

  // Module 8: ICT and Smart Money Concepts (examined critically)
  { id: "M08-L01", module: 8, title: "What the framework claims, defined precisely", objectives: ["Define the terms used by ICT and Smart Money Concepts as their proponents use them.", "Separate each term's definition from any claim about institutions."], exercise: "Write a one-line definition for each of five terms, and mark any sentence that refers to institutional intent.", minutes: 40, assessment: "written reflection", prerequisites: ["M05-L03", "M06-L04"] },
  { id: "M08-L02", module: 8, title: "Observable price behaviour versus explanations of intent", objectives: ["Describe a price pattern using only observable facts.", "Identify where an explanation adds a claim about intent that the chart cannot show."], exercise: "Take one published example and split its description into observations and interpretations.", minutes: 40, assessment: "case analysis", prerequisites: ["M08-L01"] },
  { id: "M08-L03", module: 8, title: "Testing order blocks, fair value gaps and liquidity sweeps", objectives: ["State a testable rule for each concept.", "Evaluate a rule against a stated sample with costs and without hindsight."], exercise: "Write a testable rule for one concept, specify its sample and the result that would falsify it.", minutes: 50, assessment: "case analysis", prerequisites: ["M08-L02", "M03-L04", "M02-L03"] },

  // Module 9: Macroeconomics
  { id: "M09-L01", module: 9, title: "Interest rates, inflation and currencies", objectives: ["Explain how interest rate differences relate to currency forwards.", "Explain the link between inflation expectations and nominal rates."], exercise: "Describe in writing how a 0.25 percentage point rate change could affect a currency pair, and what else would have to be true.", minutes: 40, assessment: "written reflection", prerequisites: ["M01-L02"] },
  { id: "M09-L02", module: 9, title: "Data releases and volatility", objectives: ["Describe how scheduled releases change volatility and liquidity.", "Explain why the reaction depends on expectations, not on the figure alone."], exercise: "Record price range and spread for 30 minutes around one scheduled release, and report what changed.", minutes: 40, assessment: "simulator task", prerequisites: ["M09-L01", "M04-L03"] },
  { id: "M09-L03", module: 9, title: "Bonds and yields", objectives: ["Explain the inverse relationship between price and yield.", "Describe how yields relate to expectations about policy."], exercise: "Calculate the price change of a bond for a 1 percentage point yield move using a stated duration.", minutes: 35, assessment: "worked calculation", prerequisites: ["M09-L01"] },

  // Module 10: Gold trading specialisation
  { id: "M10-L01", module: 10, title: "What drives gold", objectives: ["List the main documented drivers of gold prices.", "Distinguish documented relationships from popular explanations."], exercise: "Write a one-page summary of two drivers, each with one source and one caveat.", minutes: 40, assessment: "written reflection", prerequisites: ["M09-L01", "M02-L05"] },
  { id: "M10-L02", module: 10, title: "Sessions and liquidity", objectives: ["Describe how liquidity varies across trading sessions.", "Explain how session overlaps affect spreads."], exercise: "Measure the spread of one gold instrument across three sessions and report the figures.", minutes: 35, assessment: "journal entry", prerequisites: ["M10-L01", "M06-L01"] },
  { id: "M10-L03", module: 10, title: "Gold futures and CFDs in practice", objectives: ["Compare contract specifications, costs and roll rules.", "Explain how the broker's specification changes the position size."], exercise: "Fill in the position size calculator with your broker's gold specification and record each value and its source.", minutes: 40, assessment: "worked calculation", prerequisites: ["M10-L02", "M03-L02"] },
  { id: "M10-L04", module: 10, title: "Gold-specific sizing and risk", objectives: ["Apply the sizing method to gold with its actual volatility.", "State the limits of using a fixed stop on a volatile instrument."], exercise: "Size one gold position using the average true range for the stop and document the result.", minutes: 40, assessment: "worked calculation", prerequisites: ["M10-L03", "M04-L03"] },

  // Module 11: Strategy development and validation
  { id: "M11-L01", module: 11, title: "Turning a hypothesis into falsifiable rules", objectives: ["Write a hypothesis that states what would count against it.", "Convert it into rules that do not depend on hindsight."], exercise: "Write one hypothesis, its rules and the observations that would reject it.", minutes: 40, assessment: "written reflection", prerequisites: ["M05-L03", "M03-L05"] },
  { id: "M11-L02", module: 11, title: "Backtesting pitfalls, costs and overfitting", objectives: ["Identify look-ahead bias, survivorship and data-snooping.", "Explain how many rule variants inflate apparent results."], exercise: "Take one backtest and list every choice that was made after seeing the data.", minutes: 45, assessment: "case analysis", prerequisites: ["M11-L01"] },
  { id: "M11-L03", module: 11, title: "Transaction costs and statistical uncertainty", objectives: ["Include costs in every result.", "Compute a confidence interval for a win rate."], exercise: "Recalculate a backtest after costs and report the interval for the win rate.", minutes: 40, assessment: "worked calculation", prerequisites: ["M11-L02", "M03-L04"] },
  { id: "M11-L04", module: 11, title: "Forward testing and the decision to stop", objectives: ["Design a forward test with a fixed sample and a fixed end date.", "Explain why changing rules during a test invalidates it."], exercise: "Write a forward-test protocol with its sample size, end date and stopping rule.", minutes: 35, assessment: "written reflection", prerequisites: ["M11-L03"] },

  // Module 12: Trading psychology and independence
  { id: "M12-L01", module: 12, title: "Behavioural biases in trading decisions", objectives: ["Identify loss aversion, overconfidence and recency bias in your own records.", "Relate each bias to an observable behaviour."], exercise: "Review twenty journal entries and tag each decision with any bias you can support from the record.", minutes: 40, assessment: "journal entry", prerequisites: ["M01-L04", "M05-L03"] },
  { id: "M12-L02", module: 12, title: "Rules, emotion and deliberate practice", objectives: ["Design a pre-trade checklist.", "Explain why practice needs feedback and a stated goal."], exercise: "Write a five-item checklist and use it for ten simulated trades, recording where you departed from it.", minutes: 40, assessment: "journal entry", prerequisites: ["M12-L01"] },
  { id: "M12-L03", module: 12, title: "Monthly review and independent judgement", objectives: ["Run a structured monthly review of the journal.", "Decide what to change, and what to test before changing it."], exercise: "Complete a monthly review template for one month of records and state one change to test.", minutes: 45, assessment: "written reflection", prerequisites: ["M12-L02", "M11-L04"] },
];

export function lessonsForModule(module: number): Lesson[] {
  return LESSONS.filter((l) => l.module === module);
}

export function moduleMinutes(module: number): number {
  return lessonsForModule(module).reduce((acc, l) => acc + l.minutes, 0);
}
