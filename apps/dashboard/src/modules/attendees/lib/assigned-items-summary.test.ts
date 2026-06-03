import { describe, expect, it } from "vitest";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import { computeAssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-summary";
import type { GroupableAssignedItem } from "@/modules/attendees/lib/assigned-items-types";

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
  it("counts rows, total copies, and pending-review copies over the visible set", () => {
    const rows = groupAssignedItems([
      make("a1", "ticket", "APPROVED", "d1"),
      make("a2", "ticket", "APPROVED", "d1"),
      make("a3", "vip", "PENDING", null),
      make("a4", "meal", "APPROVED", "d2"),
    ]);

    expect(computeAssignedItemsSummary(rows)).toEqual({
      assignedItemCount: 3,
      totalAssigned: 4,
      pendingReview: 1,
    });
  });

  it("returns zeros for an empty visible set", () => {
    expect(computeAssignedItemsSummary([])).toEqual({
      assignedItemCount: 0,
      totalAssigned: 0,
      pendingReview: 0,
    });
  });
});
