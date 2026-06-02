import { describe, expect, it } from "vitest";
import {
  perDateLimitErrorKey,
  sumPerDateCapacity,
  updatePerDateLimitEntry,
} from "@/modules/items/lib/item-limits-form";

describe("perDateLimitErrorKey", () => {
  it("returns undefined for valid scoped limits", () => {
    expect(
      perDateLimitErrorKey({
        dateScope: "selected",
        selectedDateIds: ["date-1"],
        perDateLimits: [
          { eventDateId: "date-1", limit: 5 },
          { eventDateId: "date-2", limit: 0 },
        ],
      }),
    ).toBeUndefined();
  });

  it("returns the zero-specific error key", () => {
    expect(
      perDateLimitErrorKey({
        dateScope: "all",
        selectedDateIds: [],
        perDateLimits: [{ eventDateId: "date-1", limit: 0 }],
      }),
    ).toBe("items.rules.limits.perDateInvalidZero");
  });

  it("returns the generic invalid value key", () => {
    expect(
      perDateLimitErrorKey({
        dateScope: "all",
        selectedDateIds: [],
        perDateLimits: [{ eventDateId: "date-1", limit: -1 }],
      }),
    ).toBe("items.rules.limits.perDateInvalidValue");
  });
});

describe("updatePerDateLimitEntry", () => {
  it("replaces a row with a positive numeric value", () => {
    expect(
      updatePerDateLimitEntry({
        perDateLimits: [
          { eventDateId: "date-1", limit: 2 },
          { eventDateId: "date-2", limit: 3 },
        ],
        eventDateId: "date-1",
        rawValue: "12 seats",
      }),
    ).toEqual([
      { eventDateId: "date-2", limit: 3 },
      { eventDateId: "date-1", limit: 12 },
    ]);
  });

  it("removes a row when the input is cleared or zero", () => {
    expect(
      updatePerDateLimitEntry({
        perDateLimits: [{ eventDateId: "date-1", limit: 2 }],
        eventDateId: "date-1",
        rawValue: "0",
      }),
    ).toEqual([]);
  });
});

describe("sumPerDateCapacity", () => {
  it("sums positive integer input values only", () => {
    expect(
      sumPerDateCapacity([
        { inputValue: "3" },
        { inputValue: "" },
        { inputValue: "7" },
        { inputValue: "-1" },
      ]),
    ).toBe(10);
  });
});
