import { describe, expect, it } from "vitest";
import { remarkCountLabel } from "./attendee-remark-count";

describe("remarkCountLabel", () => {
  it("uses the none key for zero", () => {
    expect(remarkCountLabel(0).key).toBe("attendees.remarks.countNone");
  });

  it("uses the singular key for one", () => {
    expect(remarkCountLabel(1)).toEqual({
      key: "attendees.remarks.count",
      params: { count: 1 },
    });
  });

  it("uses the plural key for many", () => {
    expect(remarkCountLabel(4)).toEqual({
      key: "attendees.remarks.countPlural",
      params: { count: 4 },
    });
  });

  it("treats negatives as none", () => {
    expect(remarkCountLabel(-2).key).toBe("attendees.remarks.countNone");
  });
});
