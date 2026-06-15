import { describe, expect, it } from "vitest";
import {
  type DetailItemSource,
  groupAttendeeDetailItems,
} from "./attendee-detail-items";
import {
  groupAssignedItemsForItems,
  groupAssignedItemsForOverview,
  projectGroupToAllocation,
} from "./attendee-detail-overview-groups";

/** Minimal record factory — only the fields the grouper reads. */
const source = (over: {
  id: string;
  itemId: string;
  name?: string;
  category?: string | null;
  status?: DetailItemSource["status"];
  date?: {
    id: string;
    name: string;
    startsAt: string;
    isShowDay?: boolean;
  } | null;
}): DetailItemSource => ({
  id: over.id,
  status: over.status ?? "APPROVED",
  item: {
    id: over.itemId,
    name: over.name ?? over.itemId,
    category: over.category ?? "VOUCHER",
    color: null,
    icon: null,
  },
  eventDate: over.date
    ? { ...over.date, isShowDay: over.date.isShowDay ?? false }
    : null,
});

const DAY1 = {
  id: "d1",
  name: "Show Day 1",
  startsAt: "2026-06-20T08:00:00.000Z",
  isShowDay: true,
};
const DAY2 = {
  id: "d2",
  name: "Show Day 2",
  startsAt: "2026-06-21T08:00:00.000Z",
  isShowDay: true,
};
const BUILD = {
  id: "b1",
  name: "Build-up Day 1",
  startsAt: "2026-06-18T08:00:00.000Z",
  isShowDay: false,
};

/** Convenience: raw records → item-first groups → date-first overview groups. */
const overview = (records: DetailItemSource[]) =>
  groupAssignedItemsForOverview(groupAttendeeDetailItems(records));

describe("groupAssignedItemsForOverview", () => {
  it("returns a single trailing General group for only-general items", () => {
    const groups = overview([
      source({ id: "a1", itemId: "vip", name: "VIP Wristband", date: null }),
      source({ id: "a2", itemId: "merch", name: "Merch Pack", date: null }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.kind).toBe("general");
    expect(groups[0]?.rows).toHaveLength(2);
  });

  it("returns only date groups (no General) for only-date-specific items", () => {
    const groups = overview([
      source({ id: "a1", itemId: "meal", name: "Meal", date: DAY1 }),
      source({ id: "a2", itemId: "meal", name: "Meal", date: DAY2 }),
    ]);
    expect(groups.map((g) => g.kind)).toEqual(["date", "date"]);
    expect(groups.every((g) => g.kind !== "general")).toBe(true);
  });

  it("orders date groups first and General last in a mixed set", () => {
    const groups = overview([
      source({ id: "a1", itemId: "meal", name: "Meal", date: DAY1 }),
      source({ id: "a2", itemId: "vip", name: "VIP", date: null }),
      source({ id: "a3", itemId: "pass", name: "Pass", date: BUILD }),
    ]);
    expect(groups.map((g) => g.kind)).toEqual(["date", "date", "general"]);
    // Build-up Day 1 (Jun 18) sorts before Show Day 1 (Jun 20).
    expect(groups[0]).toMatchObject({
      kind: "date",
      id: "b1",
      isShowDay: false,
    });
    expect(groups[1]).toMatchObject({
      kind: "date",
      id: "d1",
      isShowDay: true,
    });
    expect(groups.at(-1)?.kind).toBe("general");
  });

  it("renders one item on multiple dates once under each date", () => {
    const groups = overview([
      source({ id: "a1", itemId: "meal", name: "Meal", date: DAY1 }),
      source({ id: "a2", itemId: "meal", name: "Meal", date: DAY2 }),
    ]);
    const day1 = groups.find((g) => g.kind === "date" && g.id === "d1");
    const day2 = groups.find((g) => g.kind === "date" && g.id === "d2");
    expect(day1?.rows).toHaveLength(1);
    expect(day2?.rows).toHaveLength(1);
    expect(day1?.rows[0]?.group.itemId).toBe("meal");
    expect(day2?.rows[0]?.group.itemId).toBe("meal");
  });

  it("never places date-specific items in General", () => {
    const groups = overview([
      source({ id: "a1", itemId: "meal", name: "Meal", date: DAY1 }),
      source({ id: "a2", itemId: "vip", name: "VIP", date: null }),
    ]);
    const general = groups.find((g) => g.kind === "general");
    expect(general?.rows).toHaveLength(1);
    expect(general?.rows[0]?.group.itemId).toBe("vip");
  });

  it("breaks date-group ties by label then id when startsAt is equal", () => {
    const SAME_A = {
      id: "z9",
      name: "Alpha",
      startsAt: "2026-07-01T00:00:00.000Z",
    };
    const SAME_B = {
      id: "a1",
      name: "Beta",
      startsAt: "2026-07-01T00:00:00.000Z",
    };
    const groups = overview([
      source({ id: "r1", itemId: "i1", date: SAME_B }),
      source({ id: "r2", itemId: "i2", date: SAME_A }),
    ]);
    // Equal startsAt → "Alpha" (z9) before "Beta" (a1) by label.
    expect(
      groups.map((g) => (g.kind === "date" ? g.label : "general")),
    ).toEqual(["Alpha", "Beta"]);
  });

  it("shows the per-date status for each date row", () => {
    const groups = overview([
      source({ id: "a1", status: "APPROVED", itemId: "meal", date: DAY1 }),
      source({ id: "a2", status: "PENDING", itemId: "meal", date: DAY2 }),
    ]);
    const day1 = groups.find((g) => g.kind === "date" && g.id === "d1");
    const day2 = groups.find((g) => g.kind === "date" && g.id === "d2");
    expect(day1?.rows[0]?.status).toBe("approved");
    expect(day2?.rows[0]?.status).toBe("pending");
  });

  it("preserves the active copy count per date row", () => {
    const groups = overview([
      source({ id: "a1", itemId: "drink", date: DAY1 }),
      source({ id: "a2", itemId: "drink", date: DAY1 }),
      source({ id: "a3", itemId: "drink", date: DAY2 }),
    ]);
    const day1 = groups.find((g) => g.kind === "date" && g.id === "d1");
    const day2 = groups.find((g) => g.kind === "date" && g.id === "d2");
    expect(day1?.rows[0]?.count).toBe(2);
    expect(day2?.rows[0]?.count).toBe(1);
  });

  it("omits empty groups and returns [] for no items", () => {
    expect(overview([])).toEqual([]);
    // A declined-only item produces no active allocations → no groups at all.
    expect(
      overview([
        source({ id: "a1", status: "DECLINED", itemId: "ghost", date: DAY1 }),
      ]),
    ).toEqual([]);
  });

  it("never labels groups 'Whole event' or 'All attendee dates'", () => {
    const groups = overview([
      source({ id: "a1", itemId: "meal", date: DAY1 }),
      source({ id: "a2", itemId: "vip", date: null }),
    ]);
    const labels = groups.flatMap((g) => (g.kind === "date" ? [g.label] : []));
    expect(labels).not.toContain("Whole event");
    expect(labels).not.toContain("All attendee dates");
    // General groups carry no display label at all (component owns the copy).
    const general = groups.find((g) => g.kind === "general");
    expect(general && "label" in general).toBe(false);
  });
});

describe("projectGroupToAllocation", () => {
  it("scopes a group to one allocation with a per-allocation key + recomputed status", () => {
    const [group] = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "meal", date: DAY1 }),
      source({ id: "a2", status: "PENDING", itemId: "meal", date: DAY2 }),
    ]);
    if (!group) throw new Error("expected a group");
    const day1 = group.allocations.find((a) => a.eventDateId === "d1");
    if (!day1) throw new Error("expected a Show Day 1 allocation");
    const projected = projectGroupToAllocation(group, day1);
    expect(projected.groupKey).toBe(`${group.groupKey}::d1`);
    expect(projected.allocations).toHaveLength(1);
    expect(projected.totalCount).toBe(1);
    expect(projected.status).toBe("approved"); // only Show Day 2 is pending
  });
});

describe("groupAssignedItemsForItems", () => {
  it("renders one editable row per date with the projection + full group", () => {
    const groups = groupAssignedItemsForItems(
      groupAttendeeDetailItems([
        source({ id: "a1", itemId: "meal", name: "Meal", date: DAY1 }),
        source({ id: "a2", itemId: "meal", name: "Meal", date: DAY2 }),
      ]),
    );
    expect(groups.map((g) => g.kind)).toEqual(["date", "date"]);
    const day1 = groups.find((g) => g.kind === "date" && g.id === "d1");
    const row = day1?.rows[0];
    expect(row?.dateGroup.allocations).toHaveLength(1);
    expect(row?.fullGroup.allocations).toHaveLength(2);
    expect(row?.dateLabel).toBe("Show Day 1");
    expect(row?.spansMultipleDates).toBe(true);
  });

  it("flags single-allocation items as not spanning, and General rows have a null date label", () => {
    const groups = groupAssignedItemsForItems(
      groupAttendeeDetailItems([
        source({ id: "a1", itemId: "pass", name: "Pass", date: DAY1 }),
        source({ id: "a2", itemId: "vip", name: "VIP", date: null }),
      ]),
    );
    const date = groups.find((g) => g.kind === "date");
    const general = groups.find((g) => g.kind === "general");
    expect(date?.rows[0]?.spansMultipleDates).toBe(false);
    expect(general?.rows[0]?.dateLabel).toBeNull();
    expect(general?.rows[0]?.spansMultipleDates).toBe(false);
  });
});
