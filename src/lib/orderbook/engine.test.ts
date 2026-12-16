import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import {
  bestAsk,
  bestBid,
  bookFromLevels,
  cancel,
  depthWithin,
  lastFillPrice,
  levelsOf,
  replenish,
  spread,
  submitLimit,
  submitMarket,
} from "./engine";

// Reference book, hand-derived. Asks: 100.00 × 10, 101.00 × 5. Bids: 99.00 × 8, 98.00 × 4.
const reference = () =>
  bookFromLevels([
    { side: "sell", price: "100", qty: "10", id: "a1" },
    { side: "sell", price: "101", qty: "5", id: "a2" },
    { side: "buy", price: "99", qty: "8", id: "b1" },
    { side: "buy", price: "98", qty: "4", id: "b2" },
  ]);

describe("order book basics (hand-derived)", () => {
  it("reports best bid, best ask and spread", () => {
    const b = reference();
    expect(bestBid(b)?.toNumber()).toBe(99);
    expect(bestAsk(b)?.toNumber()).toBe(100);
    expect(spread(b)?.toNumber()).toBe(1);
  });
  it("reports no spread when one side is empty", () => {
    const b = bookFromLevels([{ side: "buy", price: "99", qty: "1" }]);
    expect(spread(b)).toBeNull();
    expect(bestAsk(b)).toBeNull();
  });
  it("aggregates quantity at a price and counts the user's own quantity separately", () => {
    const b = bookFromLevels([
      { side: "sell", price: "100", qty: "4", owner: "book" },
      { side: "sell", price: "100", qty: "3", owner: "you", id: "y" },
    ]);
    const [level] = levelsOf(b.asks);
    expect(level.qty.toNumber()).toBe(7);
    expect(level.ownQty.toNumber()).toBe(3);
  });
  it("sums depth across the first N levels only", () => {
    expect(depthWithin(reference().asks, 1).toNumber()).toBe(10);
    expect(depthWithin(reference().asks, 2).toNumber()).toBe(15);
  });
});

describe("market orders", () => {
  it("walks the book: 12 units buy 10 at 100 and 2 at 101, average 100.1666…", () => {
    // Total = 10 × 100 + 2 × 101 = 1202. Average = 1202 / 12.
    const r = submitMarket(reference(), { id: "m1", side: "buy", qty: 12 });
    expect(r.fills.map((f) => [f.price.toNumber(), f.qty.toNumber()])).toEqual([
      [100, 10],
      [101, 2],
    ]);
    expect(r.filledQty.toNumber()).toBe(12);
    expect(r.unfilledQty.toNumber()).toBe(0);
    expect(r.averagePrice?.toNumber()).toBeCloseTo(1202 / 12, 10);
    expect(bestAsk(r.book)?.toNumber()).toBe(101); // 3 left at 101
  });
  it("fills partially when the book runs out and reports the unfilled remainder", () => {
    // Available: 10 + 5 = 15. Requested 20. Filled 15. Unfilled 5. Average = (1000 + 505) / 15.
    const r = submitMarket(reference(), { id: "m2", side: "buy", qty: 20 });
    expect(r.filledQty.toNumber()).toBe(15);
    expect(r.unfilledQty.toNumber()).toBe(5);
    expect(r.averagePrice?.toNumber()).toBeCloseTo(1505 / 15, 10);
    expect(r.book.asks).toHaveLength(0);
  });
  it("fills nothing against an empty side and leaves the whole order unfilled", () => {
    const r = submitMarket(bookFromLevels([]), { id: "m3", side: "sell", qty: 3 });
    expect(r.filledQty.toNumber()).toBe(0);
    expect(r.unfilledQty.toNumber()).toBe(3);
    expect(r.averagePrice).toBeNull();
  });
  it("respects first in, first out priority within a price level", () => {
    const b = bookFromLevels([
      { side: "buy", price: "99", qty: "3", owner: "you", id: "you-1" },
      { side: "buy", price: "99", qty: "5", owner: "book", id: "book-2" },
    ]);
    const r = submitMarket(b, { id: "s", side: "sell", qty: 4 });
    expect(r.fills.map((f) => [f.makerId, f.qty.toNumber()])).toEqual([
      ["you-1", 3],
      ["book-2", 1],
    ]);
    expect(r.fills[0].makerOwner).toBe("you");
  });
  it("rejects a zero quantity", () => {
    expect(() => submitMarket(reference(), { id: "x", side: "buy", qty: 0 })).toThrow();
  });
});

describe("limit orders", () => {
  it("fills immediately at resting prices when it crosses, and never worse than its limit", () => {
    // Buy limit 100.50 for 4. Asks at 100 (10). Crosses. Fills 4 at 100. Nothing rests.
    const r = submitLimit(reference(), { id: "l1", side: "buy", price: "100.50", qty: 4 });
    expect(r.fills.map((f) => [f.price.toNumber(), f.qty.toNumber()])).toEqual([[100, 4]]);
    expect(r.restingQty.toNumber()).toBe(0);
  });
  it("rests the remainder at its limit, so the best bid moves and the spread narrows", () => {
    // Buy limit 100.50 for 15. Fills 10 at 100. Rests 5 at 100.50. New best bid 100.50, spread 101 − 100.50 = 0.50.
    const r = submitLimit(reference(), { id: "l2", side: "buy", price: "100.50", qty: 15, owner: "you" });
    expect(r.filledQty.toNumber()).toBe(10);
    expect(r.restingQty.toNumber()).toBe(5);
    expect(bestBid(r.book)?.toNumber()).toBe(100.5);
    expect(spread(r.book)?.toNumber()).toBe(0.5);
  });
  it("a passive order that does not cross does not fill and does not change the best ask when behind it", () => {
    // Sell limit 100.50 with best bid 99 does not cross. Best ask stays at 100, so spread is unchanged.
    const r = submitLimit(reference(), { id: "p1", side: "sell", price: "100.50", qty: 2, owner: "you" });
    expect(r.filledQty.toNumber()).toBe(0);
    expect(bestAsk(r.book)?.toNumber()).toBe(100);
    expect(spread(r.book)?.toNumber()).toBe(1);
  });
  it("a passive sell in front of the best ask narrows the spread", () => {
    // Sell limit 99.50 does not cross the bid at 99, so it rests. Best ask becomes 99.50. Spread 0.50.
    const r = submitLimit(reference(), { id: "p2", side: "sell", price: "99.50", qty: 2, owner: "you" });
    expect(bestAsk(r.book)?.toNumber()).toBe(99.5);
    expect(spread(r.book)?.toNumber()).toBe(0.5);
  });
  it("rejects a zero price or quantity", () => {
    expect(() => submitLimit(reference(), { id: "x", side: "buy", price: "0", qty: 1 })).toThrow();
    expect(() => submitLimit(reference(), { id: "x", side: "buy", price: "100", qty: 0 })).toThrow();
  });
});

describe("cancellation", () => {
  it("removes the user's own resting order", () => {
    const placed = submitLimit(reference(), { id: "mine", side: "buy", price: "98.50", qty: 2, owner: "you" });
    const r = cancel(placed.book, "mine");
    expect("error" in r).toBe(false);
    if ("error" in r) return;
    expect(r.cancelledQty.toNumber()).toBe(2);
    expect(r.book.bids.some((o) => o.id === "mine")).toBe(false);
  });
  it("refuses to cancel an order that belongs to the simulated book", () => {
    const r = cancel(reference(), "b1");
    expect("error" in r && r.error).toContain("Only your own");
  });
  it("reports an unknown order id", () => {
    expect("error" in cancel(reference(), "nope")).toBe(true);
  });
});

describe("thin versus deep books (hand-derived)", () => {
  // Same best price (100). Different depth. Buy 15 units.
  const thin = bookFromLevels([
    { side: "sell", price: "100", qty: "5" },
    { side: "sell", price: "101", qty: "5" },
    { side: "sell", price: "102", qty: "5" },
  ]);
  const deep = bookFromLevels([
    { side: "sell", price: "100", qty: "50" },
    { side: "sell", price: "101", qty: "50" },
    { side: "sell", price: "102", qty: "50" },
  ]);
  it("moves the thin book's average price up by one full price step", () => {
    // Thin: 5 × 100 + 5 × 101 + 5 × 102 = 1515. Average 101.
    const r = submitMarket(thin, { id: "t", side: "buy", qty: 15 });
    expect(r.averagePrice?.toNumber()).toBe(101);
  });
  it("keeps the deep book's average at the best price", () => {
    // Deep: 15 × 100 = 1500. Average 100.
    const r = submitMarket(deep, { id: "d", side: "buy", qty: 15 });
    expect(r.averagePrice?.toNumber()).toBe(100);
  });
});

describe("liquidity replenishment", () => {
  it("restores the best ask after a level is consumed and new liquidity arrives", () => {
    const after = submitMarket(reference(), { id: "m", side: "buy", qty: 10 }).book;
    expect(bestAsk(after)?.toNumber()).toBe(101);
    const replenished = replenish(after, "sell", "100", "10", "r1");
    expect(bestAsk(replenished)?.toNumber()).toBe(100);
  });
});

describe("decimal safety", () => {
  it("adds fractional prices and quantities without binary floating-point error", () => {
    // 0.1 + 0.2 is 0.30000000000000004 in binary floats. Decimal gives exactly 0.3.
    const b = bookFromLevels([
      { side: "sell", price: "1.1", qty: "0.1" },
      { side: "sell", price: "1.1", qty: "0.2" },
    ]);
    expect(levelsOf(b.asks)[0].qty.equals(new Decimal("0.3"))).toBe(true);
  });
});

describe("last traded price (hand-derived)", () => {
  it("is the price of the final fill when a market buy walks two levels: 10 at 100, then 2 at 101 gives 101", () => {
    const book = bookFromLevels([
      { side: "sell", price: "100", qty: "10" },
      { side: "sell", price: "101", qty: "5" },
    ]);
    const r = submitMarket(book, { id: "t1", side: "buy", qty: "12" });
    expect(r.fills).toHaveLength(2);
    expect(lastFillPrice(r.fills).toString()).toBe("101");
  });

  it("refuses to take a price from an empty fill list", () => {
    expect(() => lastFillPrice([])).toThrow();
  });
});
