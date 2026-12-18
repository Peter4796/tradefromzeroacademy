import { describe, expect, it } from "vitest";
import { isLoss, parseDraft, withSign } from "./draft";

describe("profit or loss entry", () => {
  it("a leading minus marks a loss; anything else is a profit", () => {
    expect(isLoss("-40")).toBe(true);
    expect(isLoss(" -40.5")).toBe(true);
    expect(isLoss("40")).toBe(false);
    expect(isLoss("")).toBe(false);
  });
  it("withSign sets the sign without changing the digits", () => {
    expect(withSign("40", true)).toBe("-40");
    expect(withSign("-40", false)).toBe("40");
    expect(withSign("--40", true)).toBe("-40");
    expect(withSign("", true)).toBe("-");
    expect(withSign("100", false)).toBe("100");
  });
});

describe("saved drafts", () => {
  it("keeps string fields and discards anything else", () => {
    expect(parseDraft(JSON.stringify({ instrument: "XAUUSD", netPnl: "-12", n: 3 }))).toEqual({ instrument: "XAUUSD", netPnl: "-12" });
  });
  it("returns null for missing, malformed or non-object data", () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("not json")).toBeNull();
    expect(parseDraft("[1,2]")).toBeNull();
    expect(parseDraft("null")).toBeNull();
  });
});
