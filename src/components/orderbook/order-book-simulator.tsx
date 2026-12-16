"use client";

import { useMemo, useState } from "react";
import Decimal from "decimal.js";
import {
  averagePriceOf,
  bestAsk,
  bestBid,
  cancel,
  levelsOf,
  replenish,
  spread,
  submitLimit,
  submitMarket,
  type Book,
  type Fill,
  type Side,
} from "@/lib/orderbook/engine";
import { SCENARIOS, type ScenarioKey } from "@/lib/orderbook/scenarios";
import { lastFillPrice } from "@/lib/orderbook/engine";
import { buttonVariants } from "@/components/ui/button";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

/** A button styled with the design system's button variants. */
function Button({ className, variant, size, ...props }: BtnProps) {
  return <button type="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

/**
 * Educational order book simulator. Everything here is a local model. Nothing is sent to any exchange,
 * broker or server, and the book is not the global market. Orders disappear on reload.
 */
export function OrderBookSimulator() {
  const [scenario, setScenario] = useState<ScenarioKey>("thin");
  const [book, setBook] = useState<Book>(() => SCENARIOS.thin.build());
  const [qty, setQty] = useState("8");
  const [limitPrice, setLimitPrice] = useState("99.80");
  const [limitQty, setLimitQty] = useState("4");
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [counter, setCounter] = useState(1);
  /** Price of the most recent fill in this session. Null until something trades. */
  const [lastTrade, setLastTrade] = useState<Decimal | null>(null);

  const asks = useMemo(() => levelsOf(book.asks), [book]);
  const bids = useMemo(() => levelsOf(book.bids), [book]);
  const best = { bid: bestBid(book), ask: bestAsk(book) };
  const sp = spread(book);
  const own = [...book.bids, ...book.asks].filter((o) => o.owner === "you");

  function note(line: string) {
    setLog((prev) => [line, ...prev].slice(0, 8));
  }

  function run(action: () => void) {
    setError(null);
    try {
      action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The order could not be processed.");
    }
  }

  function describeFills(fills: Fill[]): string {
    return fills.map((f) => `${f.qty.toString()} at ${f.price.toFixed(2)}${f.makerOwner === "you" ? " (your resting order)" : ""}`).join(", ");
  }

  function marketOrder(side: Side) {
    run(() => {
      const q = parsePositive(qty, "Market quantity");
      const id = `mkt-${counter}`;
      setCounter((c) => c + 1);
      const r = submitMarket(book, { id, side, qty: q });
      setBook(r.book);
      if (r.fills.length) setLastTrade(lastFillPrice(r.fills));
      const avg = averagePriceOf(r.fills);
      const reference = side === "buy" ? best.ask : best.bid;
      const slip = avg && reference ? (side === "buy" ? avg.minus(reference) : reference.minus(avg)) : null;
      note(
        `Market ${side} ${q.toString()}: filled ${r.filledQty.toString()}${r.unfilledQty.gt(0) ? `, unfilled ${r.unfilledQty.toString()}` : ""}.` +
          (r.fills.length ? ` Fills: ${describeFills(r.fills)}. Average ${avg?.toFixed(4)}.` : " Nothing available to fill.") +
          (slip && slip.gt(0) ? ` Worse than the best price by ${slip.toFixed(4)}.` : ""),
      );
    });
  }

  function limitOrder(side: Side) {
    run(() => {
      const p = parsePositive(limitPrice, "Limit price");
      const q = parsePositive(limitQty, "Limit quantity");
      const id = `you-${counter}`;
      setCounter((c) => c + 1);
      const r = submitLimit(book, { id, side, price: p, qty: q, owner: "you" });
      setBook(r.book);
      if (r.fills.length) setLastTrade(lastFillPrice(r.fills));
      note(
        `Limit ${side} ${q.toString()} at ${p.toFixed(2)}: ` +
          (r.filledQty.gt(0) ? `filled ${r.filledQty.toString()} immediately (${describeFills(r.fills)}). ` : "no immediate fill. ") +
          (r.restingQty.gt(0) ? `${r.restingQty.toString()} now rests in the book.` : ""),
      );
    });
  }

  function cancelOwn(id: string) {
    run(() => {
      const r = cancel(book, id);
      if ("error" in r) throw new Error(r.error);
      setBook(r.book);
      note(`Cancelled your resting order of ${r.cancelledQty.toString()}.`);
    });
  }

  function addLiquidity(side: Side) {
    const level = side === "sell" ? best.ask : best.bid;
    const price = level ? (side === "sell" ? level : level) : new Decimal(side === "sell" ? "100" : "99");
    setBook((b) => replenish(b, side, price.toString(), "10", `rep-${counter}`));
    setCounter((c) => c + 1);
    note(`Other participants added 10 to the ${side === "sell" ? "ask" : "bid"} at ${price.toFixed(2)}. Liquidity replenished.`);
  }

  function reset(key: ScenarioKey) {
    setScenario(key);
    setBook(SCENARIOS[key].build());
    setLog([]);
    setError(null);
  }

  return (
    <div className="not-prose my-10 rounded-lg border border-ivory-300 bg-ivory-50 p-6">
      <p className="rounded-md bg-caution-bg px-4 py-3 text-sm text-navy-950">
        <strong className="font-semibold">Simulation only.</strong> This is a teaching model: a simplified, exchange-style book with one price ladder. It is not connected to any
        exchange or broker, it places no real orders, and it is not the complete gold or foreign exchange market. Nothing you do is saved.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-navy-950">Starting book:</span>
        {(Object.keys(SCENARIOS) as ScenarioKey[]).map((k) => (
          <Button key={k} variant={scenario === k ? "primary" : "outline"} size="sm" aria-pressed={scenario === k} onClick={() => reset(k)}>
            {SCENARIOS[k].label}
          </Button>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-500">{SCENARIOS[scenario].description}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <table className="w-full text-sm num">
            <caption className="mb-2 text-left text-sm font-medium text-navy-950">Order book (illustrative prices)</caption>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                <th scope="col" className="py-2">Side</th>
                <th scope="col" className="py-2 text-right">Price</th>
                <th scope="col" className="py-2 text-right">Quantity</th>
                <th scope="col" className="py-2 text-right">Your part</th>
              </tr>
            </thead>
            <tbody>
              {[...asks].reverse().map((l) => (
                <tr key={`a-${l.price.toString()}`} className="border-t border-ivory-300 text-negative">
                  <td className="py-2">Ask</td>
                  <td className="py-2 text-right">{l.price.toFixed(2)}</td>
                  <td className="py-2 text-right">{l.qty.toString()}</td>
                  <td className="py-2 text-right">{l.ownQty.gt(0) ? l.ownQty.toString() : "–"}</td>
                </tr>
              ))}
              <tr className="border-y-2 border-navy-900 bg-ivory-100">
                <td className="py-2 font-medium" colSpan={4}>
                  Spread: {sp ? sp.toFixed(2) : "not defined (one side empty)"}
                  <span className="ml-4 font-normal text-slate-700">
                    Last traded price: {lastTrade ? lastTrade.toFixed(2) : "none yet"}
                  </span>
                </td>
              </tr>
              {bids.map((l) => (
                <tr key={`b-${l.price.toString()}`} className="border-t border-ivory-300 text-positive">
                  <td className="py-2">Bid</td>
                  <td className="py-2 text-right">{l.price.toFixed(2)}</td>
                  <td className="py-2 text-right">{l.qty.toString()}</td>
                  <td className="py-2 text-right">{l.ownQty.gt(0) ? l.ownQty.toString() : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => addLiquidity("sell")}>Add 10 units to the ask</Button>
            <Button variant="outline" size="sm" onClick={() => addLiquidity("buy")}>Add 10 units to the bid</Button>
          </div>
        </div>

        <div className="space-y-6">
          <fieldset className="rounded-md border border-ivory-300 bg-white p-4">
            <legend className="px-1 text-sm font-medium text-navy-950">Market order (executes immediately)</legend>
            <label className="mt-2 block text-sm text-slate-700">
              Quantity
              <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className="mt-1 block w-full max-w-[10rem] rounded-md border border-ivory-300 px-3 py-2 num" />
            </label>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => marketOrder("buy")}>Market buy</Button>
              <Button size="sm" variant="outline" onClick={() => marketOrder("sell")}>Market sell</Button>
            </div>
          </fieldset>

          <fieldset className="rounded-md border border-ivory-300 bg-white p-4">
            <legend className="px-1 text-sm font-medium text-navy-950">Limit order (rests if not immediately filled)</legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <label className="block text-sm text-slate-700">
                Price
                <input value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} inputMode="decimal" className="mt-1 block w-full rounded-md border border-ivory-300 px-3 py-2 num" />
              </label>
              <label className="block text-sm text-slate-700">
                Quantity
                <input value={limitQty} onChange={(e) => setLimitQty(e.target.value)} inputMode="decimal" className="mt-1 block w-full rounded-md border border-ivory-300 px-3 py-2 num" />
              </label>
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => limitOrder("buy")}>Limit buy</Button>
              <Button size="sm" variant="outline" onClick={() => limitOrder("sell")}>Limit sell</Button>
            </div>
          </fieldset>

          {own.length > 0 && (
            <div className="rounded-md border border-ivory-300 bg-white p-4">
              <p className="text-sm font-medium text-navy-950">Your resting orders</p>
              <ul className="mt-2 space-y-2 text-sm">
                {own.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3">
                    <span>{o.side} {o.qty.toString()} at {o.price.toFixed(2)}</span>
                    <Button size="sm" variant="ghost" onClick={() => cancelOwn(o.id)}>Cancel</Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <p role="alert" className="text-sm text-negative">{error}</p>}

          <div aria-live="polite" className="rounded-md bg-ivory-100 p-4">
            <p className="text-sm font-medium text-navy-950">What happened</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {log.length === 0 ? <li>Place an order to see fills, partial fills and changes to the spread.</li> : log.map((l, i) => <li key={`${i}-${l}`}>{l}</li>)}
            </ul>
          </div>
        </div>
      </div>
      <p className="mt-6 text-xs text-slate-500">
        Best bid {best.bid?.toFixed(2) ?? "none"}, best ask {best.ask?.toFixed(2) ?? "none"}. Simulated FIFO priority within each price level.
      </p>
    </div>
  );
}

function parsePositive(value: string, label: string): Decimal {
  const d = new Decimal(value.trim() === "" ? NaN : value);
  if (!d.isFinite() || d.lte(0)) throw new Error(`${label} must be a number greater than zero.`);
  return d;
}
