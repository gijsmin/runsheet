import { describe, expect, it } from "vitest";
import { resolveLayoutClass } from "./layout-class";

describe("resolveLayoutClass", () => {
  it.each([
    [0, "compact"],
    [320, "compact"],
    [599, "compact"],
    [600, "medium"],
    [700, "medium"],
    [839, "medium"],
    [840, "expanded"],
    [1024, "expanded"],
  ] as const)("maps width %i to %s", (width, expected) => {
    expect(resolveLayoutClass(width)).toBe(expected);
  });

  it("treats degenerate widths as compact", () => {
    expect(resolveLayoutClass(Number.NaN)).toBe("compact");
    expect(resolveLayoutClass(-100)).toBe("compact");
  });
});
