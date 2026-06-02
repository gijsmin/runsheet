import { describe, expect, it } from "vitest";
import { resolveVirtualEstimateSize } from "./virtual-estimate-size";

describe("resolveVirtualEstimateSize", () => {
  it("uses the group estimate for group items and row estimate otherwise", () => {
    const estimateSize = resolveVirtualEstimateSize({
      flatItems: [
        {
          type: "group",
          key: "group:pending",
          groupKey: "pending",
          count: 3,
          isExpanded: true,
        },
        { type: "row", key: "row:a1", row: { id: "a1" } },
      ],
      estimateRowHeight: 44,
      estimateGroupHeaderHeight: 28,
    });

    expect(estimateSize(0)).toBe(28);
    expect(estimateSize(1)).toBe(44);
    expect(estimateSize(99)).toBe(44);
  });
});
