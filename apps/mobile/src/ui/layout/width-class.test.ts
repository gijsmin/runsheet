import { describe, expect, it } from "vitest";
import { EXPANDED_MIN_WIDTH, widthClass } from "./width-class";

describe("widthClass", () => {
  it("keeps every iPhone portrait compact", () => {
    expect(widthClass(375)).toBe("compact");
    expect(widthClass(440)).toBe("compact");
  });

  it("expands at the boundary and above (iPad portrait and landscape)", () => {
    expect(widthClass(EXPANDED_MIN_WIDTH - 1)).toBe("compact");
    expect(widthClass(EXPANDED_MIN_WIDTH)).toBe("expanded");
    expect(widthClass(834)).toBe("expanded");
    expect(widthClass(1194)).toBe("expanded");
  });
});
