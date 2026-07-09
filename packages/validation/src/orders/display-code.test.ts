import { describe, expect, it } from "vitest";
import { formatOrderDisplayCode } from "./display-code";

describe("formatOrderDisplayCode", () => {
  it("renders ORD-${displayNumber} with no padding", () => {
    expect(formatOrderDisplayCode(1)).toBe("ORD-1");
    expect(formatOrderDisplayCode(42)).toBe("ORD-42");
    expect(formatOrderDisplayCode(1200)).toBe("ORD-1200");
  });
});
