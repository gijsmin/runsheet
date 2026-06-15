import { describe, expect, it } from "vitest";
import {
  type AttendeeItemFilter,
  EMPTY_ATTENDEE_ITEM_FILTER,
  filterAssignedItemGroups,
  getAssignedItemFilterOptions,
  hasActiveItemFilters,
} from "./attendee-detail-item-filters";
import type {
  AssignedItemAllocation,
  AssignedItemGroup,
} from "./attendee-detail-items";

const alloc = (
  over: Partial<AssignedItemAllocation> & { allocationKey: string },
): AssignedItemAllocation => ({
  allocationKey: over.allocationKey,
  eventDateId: over.eventDateId ?? null,
  eventDateLabel: over.eventDateLabel ?? null,
  eventDateStartsAt: over.eventDateStartsAt ?? null,
  eventDateIsShowDay: over.eventDateIsShowDay ?? false,
  count: over.count ?? (over.approvedCount ?? 0) + (over.pendingCount ?? 0),
  approvedCount: over.approvedCount ?? 0,
  pendingCount: over.pendingCount ?? 0,
  records: over.records ?? [],
});

const group = (over: {
  itemId: string;
  name: string;
  category?: string | null;
  allocations: AssignedItemAllocation[];
}): AssignedItemGroup => {
  const approvedCount = over.allocations.reduce(
    (a, x) => a + x.approvedCount,
    0,
  );
  const pendingCount = over.allocations.reduce((a, x) => a + x.pendingCount, 0);
  return {
    groupKey: over.itemId,
    itemId: over.itemId,
    name: over.name,
    category: over.category ?? null,
    icon: null,
    color: null,
    totalCount: approvedCount + pendingCount,
    approvedCount,
    pendingCount,
    status: pendingCount > 0 ? "pending" : "approved",
    allocations: over.allocations,
  };
};

const NO_FILTER: AttendeeItemFilter = {
  search: "",
  status: "all",
  categoryId: null,
  eventDateId: null,
};

const meal = group({
  itemId: "meal",
  name: "Meal voucher",
  category: "F&B",
  allocations: [
    alloc({
      allocationKey: "meal::d1",
      eventDateId: "d1",
      eventDateLabel: "Day 1",
      approvedCount: 2,
    }),
    alloc({
      allocationKey: "meal::d2",
      eventDateId: "d2",
      eventDateLabel: "Day 2",
      approvedCount: 1,
      pendingCount: 1,
    }),
  ],
});
const vip = group({
  itemId: "vip",
  name: "VIP credential",
  category: "Credential",
  allocations: [alloc({ allocationKey: "vip::nd", pendingCount: 1 })],
});
const parking = group({
  itemId: "parking",
  name: "Parking pass",
  category: "Vehicle",
  allocations: [
    alloc({
      allocationKey: "parking::d1",
      eventDateId: "d1",
      eventDateLabel: "Day 1",
      approvedCount: 2,
    }),
  ],
});
const GROUPS = [meal, vip, parking];

describe("filterAssignedItemGroups", () => {
  it("returns every group when no filter is active", () => {
    expect(filterAssignedItemGroups(GROUPS, NO_FILTER)).toEqual(GROUPS);
  });

  it("searches by item name (case-insensitive)", () => {
    const result = filterAssignedItemGroups(GROUPS, {
      ...NO_FILTER,
      search: "meal",
    });
    expect(result.map((g) => g.itemId)).toEqual(["meal"]);
  });

  it("filters by pending status (groups with any pending copy)", () => {
    const result = filterAssignedItemGroups(GROUPS, {
      ...NO_FILTER,
      status: "pending",
    });
    expect(result.map((g) => g.itemId).sort()).toEqual(["meal", "vip"]);
  });

  it("filters by approved status (groups with any approved copy)", () => {
    const result = filterAssignedItemGroups(GROUPS, {
      ...NO_FILTER,
      status: "approved",
    });
    expect(result.map((g) => g.itemId).sort()).toEqual(["meal", "parking"]);
  });

  it("filters by category", () => {
    const result = filterAssignedItemGroups(GROUPS, {
      ...NO_FILTER,
      categoryId: "Vehicle",
    });
    expect(result.map((g) => g.itemId)).toEqual(["parking"]);
  });

  it("narrows a multi-date group to only the matching allocation and recomputes counts", () => {
    const [narrowed] = filterAssignedItemGroups([meal], {
      ...NO_FILTER,
      eventDateId: "d1",
    });
    expect(narrowed?.allocations.map((a) => a.allocationKey)).toEqual([
      "meal::d1",
    ]);
    expect(narrowed).toMatchObject({
      totalCount: 2,
      approvedCount: 2,
      pendingCount: 0,
      status: "approved",
    });
  });

  it("drops groups with no allocation on the filtered date", () => {
    const result = filterAssignedItemGroups([vip], {
      ...NO_FILTER,
      eventDateId: "d1",
    });
    expect(result).toEqual([]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(
      filterAssignedItemGroups(GROUPS, { ...NO_FILTER, search: "zzz" }),
    ).toEqual([]);
  });
});

describe("hasActiveItemFilters", () => {
  it("is false for the empty filter", () => {
    expect(hasActiveItemFilters(EMPTY_ATTENDEE_ITEM_FILTER)).toBe(false);
  });

  it("is true once any dimension is set", () => {
    expect(
      hasActiveItemFilters({ ...EMPTY_ATTENDEE_ITEM_FILTER, search: "vip" }),
    ).toBe(true);
    expect(
      hasActiveItemFilters({
        ...EMPTY_ATTENDEE_ITEM_FILTER,
        status: "pending",
      }),
    ).toBe(true);
    expect(
      hasActiveItemFilters({
        ...EMPTY_ATTENDEE_ITEM_FILTER,
        categoryId: "F&B",
      }),
    ).toBe(true);
    expect(
      hasActiveItemFilters({
        ...EMPTY_ATTENDEE_ITEM_FILTER,
        eventDateId: "d1",
      }),
    ).toBe(true);
  });

  it("ignores whitespace-only search", () => {
    expect(
      hasActiveItemFilters({ ...EMPTY_ATTENDEE_ITEM_FILTER, search: "   " }),
    ).toBe(false);
  });
});

describe("getAssignedItemFilterOptions", () => {
  it("returns deduped, sorted categories", () => {
    expect(getAssignedItemFilterOptions(GROUPS).categories).toEqual([
      "Credential",
      "F&B",
      "Vehicle",
    ]);
  });

  it("returns deduped event dates by id", () => {
    expect(getAssignedItemFilterOptions(GROUPS).eventDates).toEqual([
      { id: "d1", label: "Day 1" },
      { id: "d2", label: "Day 2" },
    ]);
  });
});
