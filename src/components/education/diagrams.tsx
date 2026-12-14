/**
 * Static, reusable educational diagrams. Every diagram states that its numbers are illustrative,
 * carries a text alternative, and uses the site's design tokens.
 */
import Decimal from "decimal.js";

export function BidAskLadder({ bid = "99.90", ask = "100.00" }: { bid?: string; ask?: string }) {
  const spread = new Decimal(ask).minus(bid).toFixed(2);
  return (
    <figure className="not-prose my-8">
      <svg viewBox="0 0 480 220" role="img" aria-labelledby="ladder-title ladder-desc" className="w-full max-w-md">
        <title id="ladder-title">Bid and ask prices</title>
        <desc id="ladder-desc">
          Ask {ask} is above bid {bid}. The difference of {spread} is the spread. Buying at the ask and selling at the bid costs the spread.
        </desc>
        <rect x="0" y="0" width="480" height="220" fill="#fbfaf7" />
        <line x1="40" y1="60" x2="440" y2="60" stroke="#0b1628" strokeDasharray="4 4" />
        <text x="40" y="52" fontSize="13" fill="#334155">Ask (sellers offer to sell at)</text>
        <text x="440" y="52" fontSize="13" textAnchor="end" fill="#0b1628" fontWeight="600">{ask}</text>
        <rect x="40" y="90" width="400" height="40" fill="#f3ebda" />
        <text x="240" y="115" fontSize="13" textAnchor="middle" fill="#0b1628">Spread {spread}</text>
        <line x1="40" y1="160" x2="440" y2="160" stroke="#0b1628" strokeDasharray="4 4" />
        <text x="40" y="152" fontSize="13" fill="#334155">Bid (buyers bid to buy at)</text>
        <text x="440" y="152" fontSize="13" textAnchor="end" fill="#0b1628" fontWeight="600">{bid}</text>
        <text x="40" y="200" fontSize="11" fill="#5b6779">Illustrative prices. Not a quote from any market.</text>
      </svg>
    </figure>
  );
}

export function LeverageBars({ equity = "1000", notional = "10000" }: { equity?: string; notional?: string }) {
  const e = new Decimal(equity), n = new Decimal(notional);
  const ratio = n.div(e).toFixed(1);
  const margin = e.div(n).mul(100).toFixed(1);
  const width = Decimal.min(n.div(e).mul(200), 400).toNumber();
  return (
    <figure className="not-prose my-8">
      <svg viewBox="0 0 480 170" role="img" aria-labelledby="lev-title lev-desc" className="w-full max-w-md">
        <title id="lev-title">Your money compared with the position it controls</title>
        <desc id="lev-desc">
          Your equity of {equity} controls a position of {notional}. That is {ratio} times leverage, with {margin} percent of the position
          covered by your own money.
        </desc>
        <rect x="0" y="0" width="480" height="170" fill="#fbfaf7" />
        <text x="40" y="40" fontSize="13" fill="#334155">Your equity: {equity}</text>
        <rect x="40" y="50" width="200" height="28" fill="#0b1628" />
        <text x="40" y="112" fontSize="13" fill="#334155">Position controlled: {notional}</text>
        <rect x="40" y="122" width={width} height="28" fill="#c6a15b" opacity="0.7" />
        <text x="40" y="164" fontSize="11" fill="#5b6779">Illustrative. Leverage {ratio}:1; margin {margin}% of position value.</text>
      </svg>
    </figure>
  );
}

export function RiskBudgetBar({ balance = "10000", riskPercent = "1" }: { balance?: string; riskPercent?: string }) {
  const b = new Decimal(balance);
  const risk = b.mul(riskPercent).div(100);
  const share = new Decimal(riskPercent);
  const w = Decimal.min(share.mul(40), 400).toNumber();
  return (
    <figure className="not-prose my-8">
      <svg viewBox="0 0 480 120" role="img" aria-labelledby="risk-title risk-desc" className="w-full max-w-md">
        <title id="risk-title">Risk as a share of the account</title>
        <desc id="risk-desc">
          On a balance of {balance}, risking {riskPercent} percent means accepting a loss of {risk.toFixed(2)} on that trade.
        </desc>
        <rect x="0" y="0" width="480" height="120" fill="#fbfaf7" />
        <rect x="40" y="40" width="400" height="28" fill="#e8e4da" />
        <rect x="40" y="40" width={w} height="28" fill="#9f1d1d" opacity="0.75" />
        <text x="40" y="92" fontSize="13" fill="#334155">
          Risk {riskPercent}% of {balance} = {risk.toFixed(2)}
        </text>
        <text x="40" y="112" fontSize="11" fill="#5b6779">Illustrative. Bar width is for comparison only.</text>
      </svg>
    </figure>
  );
}
