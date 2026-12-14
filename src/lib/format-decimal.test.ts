import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { formatDecimalMoney } from "./format";

// Hand-derived reference values.
describe("formatDecimalMoney", () => {
  it("keeps every digit of a large amount, with thousands separators", () => {
    expect(formatDecimalMoney(new Decimal("1234567.891"), "USD")).toBe("$1,234,567.89");
  });
  it("rounds half away from zero for display only", () => {
    expect(formatDecimalMoney(new Decimal("0.005"), "USD")).toBe("$0.01");
    expect(formatDecimalMoney(new Decimal("2.345"), "USD")).toBe("$2.35");
  });
  it("shows a negative balance with a minus sign, and never shows -0.00", () => {
    expect(formatDecimalMoney(new Decimal("-5"), "USD")).toBe("−$5.00");
    expect(formatDecimalMoney(new Decimal("-0.001"), "USD")).toBe("$0.00");
  });
  it("keeps the precision of a value a binary float cannot represent exactly", () => {
    // 0.1 + 0.2 in binary floating point is 0.30000000000000004; the decimal value is exactly 0.3.
    expect(formatDecimalMoney(new Decimal("0.1").plus("0.2"), "USD")).toBe("$0.30");
    expect(formatDecimalMoney(new Decimal("9007199254740993.00"), "USD")).toBe("$9,007,199,254,740,993.00");
  });
  it("uses the currency's own symbol", () => {
    expect(formatDecimalMoney(new Decimal("10"), "EUR")).toBe("€10.00");
  });
});
