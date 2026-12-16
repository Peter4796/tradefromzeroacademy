/**
 * Educational order book simulator engine.
 *
 * ILLUSTRATIVE MODEL. It implements price-time priority (best price first, then first in, first out),
 * partial fills, resting limit orders and cancellation on a single simulated book. It is NOT a copy of
 * any exchange, NOT the global gold or foreign exchange market, and it is NOT connected to any broker.
 * Nothing placed here is ever sent anywhere.
 *
 * Prices and quantities are decimal-safe (decimal.js). Immutable: each operation returns a new book.
 *
 * Known simplifications: there is no self-trade prevention, so an incoming order of the user can fill the user's
 * own resting order (the fill is labelled "your resting order"); there are no fees, no minimum tick, no hidden or
 * iceberg orders, and no order expiry. The book is a single ladder of prices, not a multi-venue market.
 */
import Decimal from "decimal.js";

export type Side = "buy" | "sell";
export type Owner = "you" | "book";

export interface Order {
  id: string;
  side: Side;
  price: Decimal;
  /** Remaining unfilled quantity. */
  qty: Decimal;
  owner: Owner;
}

export interface Book {
  /** Resting buy orders: highest price first, then oldest first. */
  bids: Order[];
  /** Resting sell orders: lowest price first, then oldest first. */
  asks: Order[];
}

export interface Fill {
  price: Decimal;
  qty: Decimal;
  /** The resting order that was consumed (maker). */
  makerId: string;
  makerOwner: Owner;
  /** The incoming order that consumed it (taker). */
  takerId: string;
}

export interface SubmitResult {
  book: Book;
  fills: Fill[];
  /** Quantity of the incoming order that was filled. */
  filledQty: Decimal;
  /** Quantity of the incoming order that did not fill. For a limit order it rests; for a market order it is lost. */
  unfilledQty: Decimal;
  /** Quantity left resting in the book after a limit order. */
  restingQty: Decimal;
  /** Volume-weighted average fill price, or null if nothing filled. */
  averagePrice: Decimal | null;
}

export type OrderInput = { id: string; side: Side; qty: Decimal | string | number; owner?: Owner };
export type LimitInput = OrderInput & { price: Decimal | string | number };

export function emptyBook(): Book {
  return { bids: [], asks: [] };
}

/** Builds a book from price levels. Each level's quantity is split into one resting order per level for clarity. */
export function bookFromLevels(levels: { side: Side; price: string | number; qty: string | number; owner?: Owner; id?: string }[]): Book {
  let book = emptyBook();
  let n = 0;
  for (const l of levels) {
    n += 1;
    book = addResting(book, {
      id: l.id ?? `${l.owner ?? "book"}-${n}`,
      side: l.side,
      price: new Decimal(l.price),
      qty: new Decimal(l.qty),
      owner: l.owner ?? "book",
    });
  }
  return book;
}

/**
 * Adds a resting order. Array.prototype.sort is stable, so a new order goes after existing orders
 * at the same price: first in, first out within each price level.
 */
function addResting(book: Book, order: Order): Book {
  if (order.qty.lte(0)) return book;
  if (order.side === "buy") {
    return { ...book, bids: [...book.bids, order].sort((a, b) => b.price.comparedTo(a.price)) };
  }
  return { ...book, asks: [...book.asks, order].sort((a, b) => a.price.comparedTo(b.price)) };
}

export function bestBid(book: Book): Decimal | null {
  return book.bids[0]?.price ?? null;
}

export function bestAsk(book: Book): Decimal | null {
  return book.asks[0]?.price ?? null;
}

/** Ask minus bid, or null if either side is empty. */
export function spread(book: Book): Decimal | null {
  const b = bestBid(book), a = bestAsk(book);
  return b && a ? a.minus(b) : null;
}

/** Total resting quantity at each price on one side, best price first. */
export function levelsOf(orders: Order[]): { price: Decimal; qty: Decimal; ownQty: Decimal }[] {
  const out: { price: Decimal; qty: Decimal; ownQty: Decimal }[] = [];
  for (const o of orders) {
    const last = out.at(-1);
    const own = o.owner === "you" ? o.qty : new Decimal(0);
    if (last && last.price.equals(o.price)) {
      last.qty = last.qty.plus(o.qty);
      last.ownQty = last.ownQty.plus(own);
    } else out.push({ price: o.price, qty: o.qty, ownQty: own });
  }
  return out;
}

/** Quantity available on one side, summed across the first `levels` price levels. */
export function depthWithin(orders: Order[], levels: number): Decimal {
  return levelsOf(orders)
    .slice(0, levels)
    .reduce((acc, l) => acc.plus(l.qty), new Decimal(0));
}

/**
 * Market order. Consumes the opposite side best price first, first in first out, until filled or the book runs out.
 * Any remainder that cannot be filled is reported as unfilled and is not placed in the book.
 */
export function submitMarket(book: Book, input: OrderInput): SubmitResult {
  const qty = new Decimal(input.qty);
  if (qty.lte(0)) throw new Error("Quantity must be greater than zero.");
  const side = input.side;
  const opposite = side === "buy" ? [...book.asks] : [...book.bids];
  const { remaining, fills, next } = match(opposite, qty, null, input.id);
  const newBook = side === "buy" ? { ...book, asks: next } : { ...book, bids: next };
  return finish(newBook, fills, qty, remaining, false);
}

/**
 * Limit order. If it crosses the opposite best price it fills immediately at resting prices, up to its limit.
 * Any remainder rests in the book at its limit price.
 */
export function submitLimit(book: Book, input: LimitInput, owner: Owner = input.owner ?? "you"): SubmitResult {
  const qty = new Decimal(input.qty);
  const price = new Decimal(input.price);
  if (qty.lte(0)) throw new Error("Quantity must be greater than zero.");
  if (price.lte(0)) throw new Error("Price must be greater than zero.");

  const crosses = (p: Decimal) =>
    input.side === "buy" ? p.lte(price) : p.gte(price);
  const opposite = input.side === "buy" ? [...book.asks] : [...book.bids];
  const { remaining, fills, next } = match(opposite, qty, crosses, input.id);
  let newBook: Book = input.side === "buy" ? { ...book, asks: next } : { ...book, bids: next };

  newBook = addResting(newBook, { id: input.id, side: input.side, price, qty: remaining, owner });
  return finish(newBook, fills, qty, remaining, true);
}

/** Cancels one of the user's own resting orders. Orders owned by the simulated book cannot be cancelled. */
export function cancel(book: Book, id: string): { book: Book; cancelledQty: Decimal } | { error: string } {
  const remove = (orders: Order[]) => {
    const found = orders.find((o) => o.id === id);
    if (!found) return null;
    return { orders: orders.filter((o) => o.id !== id), qty: found.qty, owner: found.owner };
  };
  const inBids = remove(book.bids);
  const inAsks = inBids ? null : remove(book.asks);
  const hit = inBids ?? inAsks;
  if (!hit) return { error: "No resting order with that id." };
  if (hit.owner !== "you") return { error: "Only your own orders can be cancelled." };
  return {
    book: inBids ? { ...book, bids: inBids.orders } : { ...book, asks: inAsks!.orders },
    cancelledQty: hit.qty,
  };
}

/** Adds liquidity to one side at one price, as other participants would. Used for scenarios. */
export function replenish(book: Book, side: Side, price: string | number, qty: string | number, id: string): Book {
  return addResting(book, { id, side, price: new Decimal(price), qty: new Decimal(qty), owner: "book" });
}

/** The price of the most recent fill in a list. The caller must pass at least one fill. */
export function lastFillPrice(fills: Fill[]): Decimal {
  if (fills.length === 0) throw new Error("No fills to take a price from.");
  return fills[fills.length - 1].price;
}

/** Average execution price of fills, weighted by quantity. Null when nothing filled. */
export function averagePriceOf(fills: Fill[]): Decimal | null {
  const total = fills.reduce((a, f) => a.plus(f.qty), new Decimal(0));
  if (total.isZero()) return null;
  return fills.reduce((a, f) => a.plus(f.price.mul(f.qty)), new Decimal(0)).div(total);
}

function match(
  resting: Order[],
  qty: Decimal,
  crosses: ((p: Decimal) => boolean) | null,
  takerId: string,
): { remaining: Decimal; fills: Fill[]; next: Order[] } {
  let remaining = qty;
  const fills: Fill[] = [];
  const next: Order[] = [];
  for (let i = 0; i < resting.length; i++) {
    const maker = resting[i];
    if (remaining.lte(0) || (crosses && !crosses(maker.price))) {
      next.push(...resting.slice(i));
      break;
    }
    const take = Decimal.min(remaining, maker.qty);
    fills.push({ price: maker.price, qty: take, makerId: maker.id, makerOwner: maker.owner, takerId });
    remaining = remaining.minus(take);
    const left = maker.qty.minus(take);
    if (left.gt(0)) next.push({ ...maker, qty: left });
  }
  return { remaining, fills, next };
}

/**
 * `remainingAfterMatch` is what the incoming order still needs after matching.
 * A limit order rests that remainder; a market order cannot, so the remainder is unfilled.
 */
function finish(book: Book, fills: Fill[], requested: Decimal, remainingAfterMatch: Decimal, isLimit: boolean): SubmitResult {
  const filledQty = requested.minus(remainingAfterMatch);
  return {
    book,
    fills,
    filledQty,
    unfilledQty: isLimit ? new Decimal(0) : remainingAfterMatch,
    restingQty: isLimit ? remainingAfterMatch : new Decimal(0),
    averagePrice: averagePriceOf(fills),
  };
}
