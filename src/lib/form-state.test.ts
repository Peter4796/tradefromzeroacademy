import { describe, expect, it } from "vitest";
import { safeNextPath } from "./form-state";

describe("safeNextPath", () => {
  it("keeps ordinary same-site paths", () => {
    expect(safeNextPath("/dashboard/journal")).toBe("/dashboard/journal");
    expect(safeNextPath("/learn/articles/expectancy-and-the-trading-plan?x=1")).toBe("/learn/articles/expectancy-and-the-trading-plan?x=1");
  });
  it("falls back for missing or non-string input", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath(null, "/x")).toBe("/x");
  });
  it("rejects protocol-relative, backslash and control-character tricks", () => {
    for (const bad of ["//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "https://evil.example", "dashboard", "/ /evil"]) {
      expect(safeNextPath(bad), JSON.stringify(bad)).toBe("/dashboard");
    }
  });
});
