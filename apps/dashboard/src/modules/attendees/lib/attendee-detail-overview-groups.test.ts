import { describe, expect, it } from "vitest";
import {
  type DetailItemSource,
  groupAttendeeDetailItems,
} from "./attendee-detail-items";
import {
  capAlsoOnLabels,
  groupAssignedItemsForOverview,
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

  it("renders one item on multiple dates once per date with correct Also on labels", () => {
    const groups = overview([
      source({ id: "a1", itemId: "meal", name: "Meal", date: DAY1 }),
      source({ id: "a2", itemId: "meal", name: "Meal", date: DAY2 }),
    ]);
    const day1 = groups.find((g) => g.kind === "date" && g.id === "d1");
    const day2 = groups.find((g) => g.kind === "date" && g.id === "d2");
    expect(day1?.rows[0]?.alsoOnLabels).toEqual(["Show Day 2"]);
    expect(day2?.rows[0]?.alsoOnLabels).toEqual(["Show Day 1"]);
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

describe("capAlsoOnLabels", () => {
  it("returns all labels with no remainder at or below the cap", () => {
    expect(capAlsoOnLabels([])).toEqual({ shown: [], moreCount: 0 });
    expect(capAlsoOnLabels(["A"])).toEqual({ shown: ["A"], moreCount: 0 });
    expect(capAlsoOnLabels(["A", "B"])).toEqual({
      shown: ["A", "B"],
      moreCount: 0,
    });
  });

  it("caps to the first two and counts the remainder", () => {
    expect(capAlsoOnLabels(["A", "B", "C", "D"])).toEqual({
      shown: ["A", "B"],
      moreCount: 2,
    });
  });

  it("honours a custom cap", () => {
    expect(capAlsoOnLabels(["A", "B", "C"], 1)).toEqual({
      shown: ["A"],
      moreCount: 2,
    });
  });
});
