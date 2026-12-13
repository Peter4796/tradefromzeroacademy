import type Decimal from "decimal.js";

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
