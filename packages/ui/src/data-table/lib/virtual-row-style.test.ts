import { describe, expect, it } from "vitest";
import { buildVirtualRowStyle } from "./virtual-row-style";

describe("buildVirtualRowStyle", () => {
  it("builds an absolute row style and preserves consumer styles", () => {
    expect(
      buildVirtualRowStyle({
        start: 48,
        style: { color: "red", width: "80%" },
      }),
    ).toEqual({
      position: "absolute",
      top: 0,
      left: 0,
      width: "80%",
      transform: "translateY(48px)",
      color: "red",
    });
  });
});
