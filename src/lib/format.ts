import Decimal from "decimal.js";

type Num = Decimal | number | string | null | undefined;

function toNumber(value: Exclude<Num, null | undefined>): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}

/** Formats a monetary value with explicit sign. Returns an em dash for unknown values. */
export function formatMoney(value: Num, currency = "USD", opts: { signed?: boolean } = {}): string {
  if (value === null || value === undefined) return "—";
  const n = toNumber(value);
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(n));
  if (n < 0) return `−${formatted}`;
  if (opts.signed && n > 0) return `+${formatted}`;
  return formatted;
}

export function formatR(value: Num): string {
  if (value === null || value === undefined) return "—";
  const n = toNumber(value);
  const sign = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sign}${Math.abs(n).toFixed(2)}R`;
}

export function formatPercent(value: Num, digits = 1): string {
  if (value === null || value === undefined) return "—";
  const n = toNumber(value);
  return `${n.toFixed(digits)}%`;
}

export function formatRatio(value: Num, digits = 2): string {
  if (value === null || value === undefined) return "—";
  const n = toNumber(value);
  return n.toFixed(digits);
}

/**
 * Formats a decimal amount without passing it through a binary floating-point number, so large values keep every
 * digit. Used by the authenticated workspace. Rounds half away from zero to two places for display only.
 */
export function formatDecimalMoney(value: Decimal, currency: string): string {
  const rounded = value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const negative = rounded.isNegative() && !rounded.isZero();
  const [whole, fraction] = rounded.abs().toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const symbol = new Intl.NumberFormat("en-US", { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")?.value ?? currency;
  return `${negative ? "−" : ""}${symbol}${grouped}.${fraction}`;
}
