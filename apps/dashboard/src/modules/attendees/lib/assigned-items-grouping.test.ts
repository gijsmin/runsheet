import { describe, expect, it } from "vitest";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import type {
  AssignedItemStatus,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const item = (id: string, name: string, category = "Ticket") => ({
  id,
  name,
  category,
  description: null,
  color: null,
  icon: null,
});

const date = (id: string, startsAt: string, name?: string) => ({
  id,
  startsAt,
  endsAt: null,
  name: name ?? null,
});

const copy = (
  overrides: Partial<GroupableAssignedItem> &
    Pick<GroupableAssignedItem, "id" | "item">,
): GroupableAssignedItem => ({
  status: "APPROVED" as AssignedItemStatus,
  createdAt: "2026-06-01T00:00:00.000Z",
  eventDate: null,
  ...overrides,
});

describe("groupAssignedItems", () => {
  it("groups same item + same date into one row with quantity (newest copy first)", () => {
    const rows = groupAssignedItems([
      copy({
        id: "a1",
        createdAt: "2026-06-01T00:00:00.000Z",
        item: item("i1", "Weekend Ticket"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
      copy({
        id: "a2",
        createdAt: "2026-06-02T00:00:00.000Z",
        item: item("i1", "Weekend Ticket"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.quantity).toBe(2);
    expect(rows[0]?.copies.map((c) => c.id)).toEqual(["a2", "a1"]);
  });

  it("keeps the same item on different dates as separate rows", () => {
    const rows = groupAssignedItems([
      copy({
        id: "a1",
        item: item("i1", "Meal voucher"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z", "Sat Jun 20"),
      }),
      copy({
        id: "a2",
        item: item("i1", "Meal voucher"),
        eventDate: date("d2", "2026-06-21T12:00:00.000Z", "Sun Jun 21"),
      }),
    ]);

    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.eventDate?.id)).toEqual(["d1", "d2"]);
  });

  it("treats null event date as its own bucket", () => {
    const rows = groupAssignedItems([
      copy({ id: "a1", item: item("i1", "VIP credential"), eventDate: null }),
      copy({
        id: "a2",
        item: item("i1", "VIP credential"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);

    expect(rows).toHaveLength(2);
  });

  it("excludes soft-deleted copies", () => {
    const rows = groupAssignedItems([
      copy({ id: "a1", item: item("i1", "Parking") }),
      copy({
        id: "a2",
        item: item("i1", "Parking"),
        deletedAt: "2026-06-02T00:00:00.000Z",
      }),
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.quantity).toBe(1);
  });

  it("summarizes mixed statuses with dominant + mixed flag", () => {
    const rows = groupAssignedItems([
      copy({
        id: "a1",
        item: item("i1", "Weekend Ticket"),
        status: "APPROVED",
      }),
      copy({
        id: "a2",
        item: item("i1", "Weekend Ticket"),
        status: "APPROVED",
      }),
      copy({ id: "a3", item: item("i1", "Weekend Ticket"), status: "PENDING" }),
    ]);

    const summary = rows[0]?.statusSummary;
    expect(summary?.total).toBe(3);
    expect(summary?.byStatus.APPROVED).toBe(2);
    expect(summary?.byStatus.PENDING).toBe(1);
    expect(summary?.dominant).toBe("APPROVED");
    expect(summary?.mixed).toBe(true);
  });

  it("derives issue and downloadable summaries only from mock data", () => {
    const rows = groupAssignedItems([
      copy({
        id: "a1",
        item: item("i1", "Weekend Ticket"),
        issue: {
          issuedAt: "2026-06-15T09:00:00.000Z",
          issuedByName: "Jules R.",
        },
        downloadable: { available: true },
      }),
      copy({ id: "a2", item: item("i1", "Weekend Ticket") }),
    ]);

    expect(rows[0]?.issueSummary).toEqual({
      issuedCount: 1,
      total: 2,
      latest: {
        issuedAt: "2026-06-15T09:00:00.000Z",
        issuedByName: "Jules R.",
      },
    });
    expect(rows[0]?.downloadableSummary).toEqual({
      availableCount: 1,
      total: 2,
    });
  });

  it("returns no issue/downloadable summary when no copy carries mock data", () => {
    const rows = groupAssignedItems([
      copy({ id: "a1", item: item("i1", "Weekend Ticket") }),
    ]);
    expect(rows[0]?.issueSummary).toBeNull();
    expect(rows[0]?.downloadableSummary).toBeNull();
  });

  it("preserves first-seen (assignment) order of item/date groups", () => {
    const rows = groupAssignedItems([
      copy({
        id: "a1",
        item: item("i2", "Weekend Ticket"),
        eventDate: date("d2", "2026-06-21T12:00:00.000Z"),
      }),
      copy({
        id: "a3",
        item: item("i1", "Backstage Wristband"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
      copy({
        id: "a2",
        item: item("i2", "Weekend Ticket"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);
    // Order follows first occurrence: Weekend Ticket/d2, Backstage/d1, Weekend Ticket/d1.
    expect(rows.map((r) => `${r.item.name}:${r.eventDate?.id}`)).toEqual([
      "Weekend Ticket:d2",
      "Backstage Wristband:d1",
      "Weekend Ticket:d1",
    ]);
  });
});
