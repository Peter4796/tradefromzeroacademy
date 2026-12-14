/**
 * Fixed, labelled starting books for the educational simulator. Prices are illustrative and are not
 * quotes from any market. Thin and deep books share best prices so depth is the only difference.
 */
import { bookFromLevels, type Book } from "./engine";

export type ScenarioKey = "thin" | "deep";

export const SCENARIOS: Record<ScenarioKey, { label: string; description: string; build: () => Book }> = {
  thin: {
    label: "Thin book",
    description: "Five units at each of three price levels on each side. A moderate order exhausts the best price quickly.",
    build: () =>
      bookFromLevels([
        { side: "sell", price: "100.00", qty: "5" },
        { side: "sell", price: "100.50", qty: "5" },
        { side: "sell", price: "101.00", qty: "5" },
        { side: "buy", price: "99.50", qty: "5" },
        { side: "buy", price: "99.00", qty: "5" },
        { side: "buy", price: "98.50", qty: "5" },
      ]),
  },
  deep: {
    label: "Deep book",
    description: "Fifty units at the same three price levels on each side. The same order barely moves the average price.",
    build: () =>
      bookFromLevels([
        { side: "sell", price: "100.00", qty: "50" },
        { side: "sell", price: "100.50", qty: "50" },
        { side: "sell", price: "101.00", qty: "50" },
        { side: "buy", price: "99.50", qty: "50" },
        { side: "buy", price: "99.00", qty: "50" },
        { side: "buy", price: "98.50", qty: "50" },
      ]),
  },
};
