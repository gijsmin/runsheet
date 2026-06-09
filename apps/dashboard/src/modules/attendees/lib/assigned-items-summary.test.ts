import { describe, expect, it } from "vitest";
import { filterAssignedItemGroups } from "@/modules/attendees/lib/assigned-items-filtering";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import { getAssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-summary";
import type {
  AssignedItemsFilter,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const baseItem = { description: null, color: null, icon: null };

const make = (
  id: string,
  itemId: string,
  status: GroupableAssignedItem["status"],
  dateId: string | null,
): GroupableAssignedItem => ({
  id,
  status,
  createdAt: "2026-06-01T00:00:00.000Z",
  item: { id: itemId, name: itemId, category: "Ticket", ...baseItem },
  eventDate: dateId
    ? {
        id: dateId,
        startsAt: "2026-06-20T12:00:00.000Z",
        endsAt: null,
        name: dateId,
      }
    : null,
});

describe("computeAssignedItemsSummary", () => {
  const filter = (
    overrides: Partial<AssignedItemsFilter>,
  ): AssignedItemsFilter => ({
    search: "",
    status: "all",
    eventDateIds: [],
    ...overrides,
  });

  it("counts accreditation types and assigned totals over the full grouped set", () => {
    const groups = groupAssignedItems([
      make("a1", "ticket", "APPROVED", "d1"),
      make("a2", "ticket", "APPROVED", "d1"),
      make("a3", "vip", "PENDING", null),
      make("a4", "meal", "APPROVED", "d2"),
    ]);

    expect(getAssignedItemsSummary(groups, groups, filter({}))).toEqual({
      totalTypes: 3,
      visibleTypes: 3,
      totalAssigned: 4,
      visibleAssigned: 4,
      pendingReview: 1,
      filtered: false,
    });
  });

  it("counts matched nested units separately when filters are active", () => {
    const groups = groupAssignedItems([
      make("a1", "ticket", "APPROVED", "d1"),
      make("a2", "ticket", "APPROVED", "d1"),
      make("a3", "ticket", "PENDING", "d2"),
      make("a4", "vip", "PENDING", null),
      make("a5", "meal", "APPROVED", "d2"),
    ]);
    const activeFilter = filter({ status: "pending" });
    const visible = filterAssignedItemGroups(groups, activeFilter);

    expect(getAssignedItemsSummary(groups, visible, activeFilter)).toEqual({
      totalTypes: 3,
      visibleTypes: 2,
      totalAssigned: 5,
      visibleAssigned: 2,
      pendingReview: 2,
      filtered: true,
    });
  });

  it("returns zeros for an empty grouped set", () => {
    expect(getAssignedItemsSummary([], [], filter({}))).toEqual({
      totalTypes: 0,
      visibleTypes: 0,
      totalAssigned: 0,
      visibleAssigned: 0,
      pendingReview: 0,
      filtered: false,
    });
  });
});
