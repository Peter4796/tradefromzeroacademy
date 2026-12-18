import { describe, expect, it } from "vitest";
import { parseCsv, safeCell, suggestMapping, toCsv } from "./csv";

describe("CSV reading (RFC 4180)", () => {
  it("reads quoted cells with embedded commas, quotes and line breaks", () => {
    const r = parseCsv('symbol,notes\r\nEURUSD,"said ""hold"", then\nexited"\r\n');
    expect(r.delimiter).toBe(",");
    expect(r.rows).toEqual([
      ["symbol", "notes"],
      ["EURUSD", 'said "hold", then\nexited'],
    ]);
  });

  it("detects a semicolon delimiter from the header", () => {
    const r = parseCsv("symbol;side;net\nXAUUSD;buy;12,50\n");
    expect(r.delimiter).toBe(";");
    expect(r.rows[1]).toEqual(["XAUUSD", "buy", "12,50"]);
  });

  it("strips a byte-order mark and blank lines", () => {
    const r = parseCsv("﻿symbol,net\n\n,\nGBPUSD,5\n");
    expect(r.rows).toEqual([
      ["symbol", "net"],
      ["GBPUSD", "5"],
    ]);
  });

  it("keeps a trailing empty cell", () => {
    expect(parseCsv("a,b,c\n1,2,\n").rows[1]).toEqual(["1", "2", ""]);
  });
});

describe("CSV writing and formula safety", () => {
  it("prefixes text that starts with a formula character, and never changes numbers", () => {
    expect(safeCell("=HYPERLINK(\"x\")")).toBe("'=HYPERLINK(\"x\")");
    expect(safeCell("+cmd")).toBe("'+cmd");
    expect(safeCell("@SUM")).toBe("'@SUM");
    expect(safeCell("-125.50")).toBe("-125.50");
    expect(safeCell("-")).toBe("'-");
    expect(safeCell("plain")).toBe("plain");
  });

  it("quotes cells with commas, quotes or line breaks, and ends with CRLF", () => {
    expect(toCsv(["a", "b"], [["x,y", 'say "hi"']])).toBe('a,b\r\n"x,y","say ""hi"""\r\n');
  });

  it("round-trips through the reader", () => {
    const text = toCsv(["instrument", "notes"], [["XAUUSD", "line one\nline two, with comma"], ["EURUSD", null]]);
    expect(parseCsv(text).rows).toEqual([
      ["instrument", "notes"],
      ["XAUUSD", "line one\nline two, with comma"],
      ["EURUSD", ""],
    ]);
  });
});

describe("column suggestions", () => {
  it("maps common header names to journal fields", () => {
    const m = suggestMapping(["Symbol", "Direction", "Close Time", "Profit", "Commission", "Stop Loss"]);
    expect(m).toEqual({ instrument: 0, side: 1, closedAt: 2, netPnl: 3, commission: 4, stopPrice: 5 });
  });

  it("never uses one column for two fields", () => {
    const m = suggestMapping(["net", "pnl"]);
    expect(new Set(Object.values(m)).size).toBe(Object.keys(m).length);
  });

  it("leaves a field unmapped when no header matches", () => {
    expect(suggestMapping(["foo", "bar"])).toEqual({});
  });
});
