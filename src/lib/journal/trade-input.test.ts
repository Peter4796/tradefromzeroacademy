import { describe, expect, it } from "vitest";
import { parseTags, resolveNet, validateTradeInput, type TradeFormInput } from "./trade-input";

const ACCOUNT = "6f1d2c3a-1111-4222-8333-944455556666";

/** A complete, valid quick-log input. Each test changes one thing. */
const base: TradeFormInput = {
  accountId: ACCOUNT,
  instrument: "xauusd",
  side: "buy",
  closedLocal: "2026-12-18T12:00",
  timezone: "UTC",
  netPnl: "125.50",
};

function expectOk(input: TradeFormInput) {
  const r = validateTradeInput(input);
  if (!r.ok) throw new Error(`expected ok, got ${JSON.stringify(r.errors)}`);
  return r.value;
}

describe("the net P&L rule (hand-derived)", () => {
  it("stores entered net as entered and never subtracts costs from it", () => {
    // Net typed as 100.00, with commission 7 and other costs 3. The stored net must still be 100.0000.
    const v = expectOk({ ...base, netPnl: "100", commission: "7", otherCosts: "3" });
    expect(v.netPnl).toBe("100.0000");
    expect(v.netSource).toBe("entered");
  });

  it("computes net from gross minus commission, swap and other costs when net is empty", () => {
    // Gross 200, commission 7, other costs 3, swap -2: net = 200 - 7 - 3 + (-2) = 188.
    const v = expectOk({ ...base, netPnl: "", grossPnl: "200", commission: "7", otherCosts: "3", swap: "-2" });
    expect(v.netPnl).toBe("188.0000");
    expect(v.netSource).toBe("computed");
  });

  it("adds a credit swap (positive) to the computed net", () => {
    // Gross 50, commission 1, swap +4: net = 50 - 1 + 4 = 53.
    const r = resolveNet({ net: null, gross: "50", commission: "1", swap: "4", fees: null });
    expect(r).toEqual({ ok: true, net: "53.0000", source: "computed" });
  });

  it("refuses when neither net nor gross is given", () => {
    const r = validateTradeInput({ ...base, netPnl: "", grossPnl: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.netPnl).toMatch(/Enter the net/);
  });

  it("accepts a zero net as a breakeven, not as missing", () => {
    const v = expectOk({ ...base, netPnl: "0" });
    expect(v.netPnl).toBe("0.0000");
  });
});

describe("required fields and direction", () => {
  it("maps buy to long and sell to short", () => {
    expect(expectOk({ ...base, side: "buy" }).direction).toBe("long");
    expect(expectOk({ ...base, side: "sell" }).direction).toBe("short");
    expect(expectOk({ ...base, side: "SHORT" }).direction).toBe("short");
  });

  it("requires account, instrument, direction, closing time and net", () => {
    const r = validateTradeInput({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["accountId", "closedLocal", "instrument", "netPnl", "side"]);
  });

  it("uppercases the instrument and rejects a bad symbol", () => {
    expect(expectOk({ ...base, instrument: " eurusd " }).instrument).toBe("EURUSD");
    const r = validateTradeInput({ ...base, instrument: "EUR USD!" });
    expect(!r.ok && r.errors.instrument).toMatch(/Enter an instrument symbol/);
  });
});

describe("time handling", () => {
  it("converts the local close time using the supplied timezone", () => {
    const v = expectOk({ ...base, closedLocal: "2026-12-18T12:00", timezone: "America/New_York" });
    expect(v.closedAt.toISOString()).toBe("2026-12-18T17:00:00.000Z");
  });

  it("refuses a close time inside the spring-forward gap, with a message", () => {
    const r = validateTradeInput({ ...base, closedLocal: "2026-03-29T01:30", timezone: "Europe/London" });
    expect(!r.ok && r.errors.closedLocal).toMatch(/does not exist/);
  });

  it("flags an ambiguous autumn time and uses the earlier instant", () => {
    const v = expectOk({ ...base, closedLocal: "2026-10-25T01:30", timezone: "Europe/London" });
    expect(v.ambiguousTime).toBe(true);
    expect(v.closedAt.toISOString()).toBe("2026-10-25T00:30:00.000Z");
  });

  it("uses an explicit instant in preference to the local time", () => {
    const v = expectOk({ ...base, closedAtIso: "2026-12-01T08:15:00Z", closedLocal: "2020-01-01T00:00" });
    expect(v.closedAt.toISOString()).toBe("2026-12-01T08:15:00.000Z");
  });

  it("refuses an open time after the close time", () => {
    const r = validateTradeInput({ ...base, openedLocal: "2026-12-18T13:00", closedLocal: "2026-12-18T12:00" });
    expect(!r.ok && r.errors.openedLocal).toMatch(/before the close/);
  });
});

describe("optional fields stay optional (unknown is null, never zero)", () => {
  it("leaves every optional field null when not given", () => {
    const v = expectOk(base);
    expect(v.entryPrice).toBeNull();
    expect(v.quantity).toBeNull();
    expect(v.initialRisk).toBeNull();
    expect(v.commission).toBeNull();
    expect(v.swap).toBeNull();
    expect(v.planFollowed).toBeNull();
    expect(v.session).toBeNull();
    expect(v.flags.fomo).toBeNull();
    expect(v.tags).toEqual([]);
  });

  it("records a planned risk of zero as an error rather than as an R basis", () => {
    const r = validateTradeInput({ ...base, plannedRisk: "0" });
    expect(!r.ok && r.errors.plannedRisk).toMatch(/greater than zero/);
  });

  it("reads plan adherence and behaviour flags as yes, no, or not recorded", () => {
    const v = expectOk({ ...base, planFollowed: "no", flags: { fomo: "yes", overtrading: "no" } });
    expect(v.planFollowed).toBe(false);
    expect(v.flags.fomo).toBe(true);
    expect(v.flags.overtrading).toBe(false);
    expect(v.flags.movedStop).toBeNull();
  });

  it("rejects an unknown session or emotional state", () => {
    const r = validateTradeInput({ ...base, session: "tokyo-ish", emotionalState: "mystical" });
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["emotionalState", "session"]);
  });

  it("rejects a prices field that is not a positive decimal", () => {
    const r = validateTradeInput({ ...base, entryPrice: "-2000", stopPrice: "abc" });
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["entryPrice", "stopPrice"]);
  });

  it("rejects money with more than four decimal places", () => {
    const r = validateTradeInput({ ...base, netPnl: "10.12345" });
    expect(!r.ok && r.errors.netPnl).toMatch(/four decimal places/);
  });
});

describe("tags", () => {
  it("normalises case, spacing and duplicates", () => {
    expect(parseTags("  Breakout, retest ,breakout,  HIGH  volatility ")).toEqual({ tags: ["breakout", "retest", "high volatility"] });
  });

  it("refuses more than ten tags and invalid characters", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `t${i}`).join(",");
    expect(parseTags(eleven).error).toMatch(/10 tags or fewer/);
    expect(parseTags("bad#tag").error).toMatch(/letters, digits/);
  });
});
