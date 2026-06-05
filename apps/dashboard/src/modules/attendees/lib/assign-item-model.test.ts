import { describe, expect, it } from "vitest";
import {
  type AssignItemSelection,
  buildAssignSpecs,
  computeAssignCount,
  deriveUniformFromPerDate,
  isSelectionValid,
  resolveEffectiveDateIds,
  seedPerDate,
  syncPerDate,
} from "@/modules/attendees/lib/assign-item-model";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

const noDateItem: AssignableItemOption = {
  id: "i-ticket",
  name: "Weekend Ticket",
  category: "Access",
  icon: "ticket",
  color: "#5E6AD2",
  supportsDates: false,
  dates: [],
};

const dateItem: AssignableItemOption = {
  id: "i-meal",
  name: "Meal Voucher",
  category: "Voucher",
  icon: "voucher",
  color: "#F2994A",
  supportsDates: true,
  dates: [
    { id: "d-fri", label: "Fri Jun 21", weekday: "FRI", dayLabel: "21 Jun" },
    { id: "d-sat", label: "Sat Jun 22", weekday: "SAT", dayLabel: "22 Jun" },
    { id: "d-sun", label: "Sun Jun 23", weekday: "SUN", dayLabel: "23 Jun" },
  ],
};

const loneItem: AssignableItemOption = {
  id: "i-parking",
  name: "Parking",
  category: "Parking",
  icon: "parking",
  color: "#1A5FBF",
  supportsDates: true,
  dates: [
    { id: "d-weekend", label: "Weekend", weekday: null, dayLabel: "Weekend" },
  ],
};

const base: AssignItemSelection = {
  item: null,
  dateIds: [],
  quantity: 1,
  perDateMode: false,
  perDateQuantities: {},
};

describe("computeAssignCount", () => {
  it("is 0 in the empty zero-state (no item selected)", () => {
    expect(computeAssignCount(base)).toBe(0);
    expect(isSelectionValid(base)).toBe(false);
  });

  it("counts the uniform quantity for a no-date item", () => {
    expect(computeAssignCount({ ...base, item: noDateItem, quantity: 1 })).toBe(
      1,
    );
    expect(computeAssignCount({ ...base, item: noDateItem, quantity: 2 })).toBe(
      2,
    );
  });

  it("counts the lone implied date for a single-date item", () => {
    expect(computeAssignCount({ ...base, item: loneItem, quantity: 3 })).toBe(
      3,
    );
  });

  it("is disabled (0) for a date item with no dates selected", () => {
    expect(computeAssignCount({ ...base, item: dateItem, dateIds: [] })).toBe(
      0,
    );
  });

  it("multiplies a uniform quantity across selected dates", () => {
    expect(
      computeAssignCount({
        ...base,
        item: dateItem,
        dateIds: ["d-fri", "d-sun"],
        quantity: 1,
      }),
    ).toBe(2);
    expect(
      computeAssignCount({
        ...base,
        item: dateItem,
        dateIds: ["d-fri", "d-sun"],
        quantity: 3,
      }),
    ).toBe(6);
  });

  it("sums per-date quantities when per-date mode is active", () => {
    expect(
      computeAssignCount({
        ...base,
        item: dateItem,
        dateIds: ["d-fri", "d-sat", "d-sun"],
        quantity: 1,
        perDateMode: true,
        perDateQuantities: { "d-fri": 2, "d-sat": 1, "d-sun": 3 },
      }),
    ).toBe(6);
  });

  it("falls back to the uniform quantity for missing per-date entries", () => {
    expect(
      computeAssignCount({
        ...base,
        item: dateItem,
        dateIds: ["d-fri", "d-sat"],
        quantity: 4,
        perDateMode: true,
        perDateQuantities: { "d-fri": 2 },
      }),
    ).toBe(6);
  });

  it("ignores per-date mode with a single selected date (uniform wins)", () => {
    expect(
      computeAssignCount({
        ...base,
        item: dateItem,
        dateIds: ["d-fri"],
        quantity: 5,
        perDateMode: true,
        perDateQuantities: { "d-fri": 9 },
      }),
    ).toBe(5);
  });

  it("counts a many-date selection (6 of 14)", () => {
    const manyItem: AssignableItemOption = {
      ...dateItem,
      dates: Array.from({ length: 14 }, (_, index) => ({
        id: `d-${index}`,
        label: `Day ${index}`,
      })),
    };
    const selected = ["d-0", "d-1", "d-2", "d-7", "d-8", "d-9"];
    expect(
      computeAssignCount({
        ...base,
        item: manyItem,
        dateIds: selected,
        quantity: 1,
      }),
    ).toBe(6);
  });
});

describe("buildAssignSpecs", () => {
  it("returns no specs for an invalid selection", () => {
    expect(buildAssignSpecs(base, "PENDING")).toEqual([]);
  });

  it("builds one no-date spec carrying the status", () => {
    expect(
      buildAssignSpecs({ ...base, item: noDateItem, quantity: 2 }, "APPROVED"),
    ).toEqual([
      {
        itemId: "i-ticket",
        eventDateId: null,
        quantity: 2,
        status: "APPROVED",
      },
    ]);
  });

  it("builds one spec per selected date with per-date quantities", () => {
    expect(
      buildAssignSpecs(
        {
          ...base,
          item: dateItem,
          dateIds: ["d-fri", "d-sun"],
          quantity: 1,
          perDateMode: true,
          perDateQuantities: { "d-fri": 2, "d-sun": 3 },
        },
        "PENDING",
      ),
    ).toEqual([
      {
        itemId: "i-meal",
        eventDateId: "d-fri",
        quantity: 2,
        status: "PENDING",
      },
      {
        itemId: "i-meal",
        eventDateId: "d-sun",
        quantity: 3,
        status: "PENDING",
      },
    ]);
  });
});

describe("resolveEffectiveDateIds", () => {
  it("maps a no-date item to the single null date", () => {
    expect(resolveEffectiveDateIds(noDateItem, [])).toEqual([null]);
  });

  it("uses the lone implied date over any selection", () => {
    expect(resolveEffectiveDateIds(loneItem, [])).toEqual(["d-weekend"]);
  });

  it("uses the explicit selection for multi-date items", () => {
    expect(resolveEffectiveDateIds(dateItem, ["d-sat"])).toEqual(["d-sat"]);
  });
});

describe("per-date mode seeding", () => {
  it("seeds every selected date with the uniform quantity", () => {
    expect(seedPerDate(["d-fri", "d-sun"], 2)).toEqual({
      "d-fri": 2,
      "d-sun": 2,
    });
  });

  it("derives the uniform quantity from the first date when leaving per-date", () => {
    expect(
      deriveUniformFromPerDate(["d-fri", "d-sun"], { "d-fri": 4 }, 1),
    ).toBe(4);
    expect(deriveUniformFromPerDate([], {}, 7)).toBe(7);
  });

  it("syncs the per-date map to a new selection: keep, add, drop", () => {
    expect(
      syncPerDate(["d-fri", "d-sat"], { "d-fri": 5, "d-sun": 9 }, 1),
    ).toEqual({ "d-fri": 5, "d-sat": 1 });
  });
});
