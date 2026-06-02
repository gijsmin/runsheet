import { describe, expect, it } from "vitest";
import { resolveDataTableRowRenderProps } from "./row-render-props";

describe("resolveDataTableRowRenderProps", () => {
  it("uses the consumer row element before the instance fallback", () => {
    const result = resolveDataTableRowRenderProps({
      rowComponent: "button",
      rowProps: {
        as: "a",
        className: "custom-row",
        style: { color: "red" },
        href: "/example",
      },
    });

    expect(result.Component).toBe("a");
    expect(result.className).toBe("custom-row");
    expect(result.style).toEqual({ color: "red" });
    expect(result.restRowProps).toEqual({ href: "/example" });
  });

  it("falls back to the instance row component and then div", () => {
    expect(
      resolveDataTableRowRenderProps({
        rowComponent: "button",
        rowProps: {},
      }).Component,
    ).toBe("button");

    expect(
      resolveDataTableRowRenderProps({
        rowComponent: undefined,
        rowProps: {},
      }).Component,
    ).toBe("div");
  });
});
