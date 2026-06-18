import { describe, expect, it } from "vitest";
import {
  type DetailItemSource,
  getAttendeeDetailItemStatus,
  groupAttendeeDetailItems,
  summarizeAttendeeDetailItems,
} from "./attendee-detail-items";

/** Minimal record factory — only the fields the grouper reads. */
const source = (over: {
  id: string;
  status?: DetailItemSource["status"];
  itemId: string;
  name?: string;
  category?: string | null;
  date?: { id: string; name: string; startsAt: string } | null;
  issuedAt?: string | null;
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
  eventDate: over.date ?? null,
  issuedAt: over.issuedAt ?? null,
});

const DAY1 = {
  id: "d1",
  name: "Show Day 1",
  startsAt: "2026-06-20T08:00:00.000Z",
};
const DAY2 = {
  id: "d2",
  name: "Show Day 2",
  startsAt: "2026-06-21T08:00:00.000Z",
};

describe("groupAttendeeDetailItems", () => {
  it("collapses the same item on different dates into one parent with two allocations", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", name: "Drink Tokens", date: DAY1 }),
      source({ id: "a2", itemId: "drink", name: "Drink Tokens", date: DAY1 }),
      source({ id: "a3", itemId: "drink", name: "Drink Tokens", date: DAY2 }),
    ]);
    expect(groups).toHaveLength(1);
    const group = groups[0];
    expect(group).toMatchObject({
      groupKey: "drink",
      itemId: "drink",
      name: "Drink Tokens",
      totalCount: 3,
      approvedCount: 3,
      pendingCount: 0,
      status: "approved",
    });
    expect(group?.allocations).toHaveLength(2);
    expect(group?.allocations.map((a) => a.allocationKey)).toEqual([
      "drink::d1",
      "drink::d2",
    ]);
    expect(group?.allocations[0]).toMatchObject({
      eventDateId: "d1",
      eventDateLabel: "Show Day 1",
      count: 2,
    });
    expect(group?.allocations[1]).toMatchObject({
      eventDateId: "d2",
      count: 1,
    });
  });

  it("combines same item + date copies into one allocation", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", date: DAY2 }),
      source({ id: "a2", itemId: "drink", date: DAY2 }),
      source({ id: "a3", itemId: "drink", date: DAY2 }),
    ]);
    expect(groups[0]?.allocations).toHaveLength(1);
    expect(groups[0]?.allocations[0]).toMatchObject({ count: 3 });
    expect(groups[0]?.allocations[0]?.records).toHaveLength(3);
  });

  it("keeps same-name items with different ids as separate parent groups", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "item-A", name: "Wristband", date: DAY1 }),
      source({ id: "a2", itemId: "item-B", name: "Wristband", date: DAY1 }),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.itemId).sort()).toEqual(["item-A", "item-B"]);
  });

  it("excludes declined/revoked copies from allocations and counts", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a2", status: "DECLINED", itemId: "drink", date: DAY2 }),
      source({ id: "a3", status: "REVOKED", itemId: "drink", date: DAY2 }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ totalCount: 1, approvedCount: 1 });
    expect(groups[0]?.allocations[0]?.count).toBe(1);
  });

  it("drops a group whose copies are all declined/revoked", () => {
    expect(
      groupAttendeeDetailItems([
        source({ id: "a1", status: "DECLINED", itemId: "ghost", date: DAY1 }),
        source({ id: "a2", status: "REVOKED", itemId: "ghost", date: DAY1 }),
      ]),
    ).toEqual([]);
  });

  it("sums parent counts from allocations and flags pending if any allocation has a pending copy", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY1 }),
      source({ id: "a2", status: "APPROVED", itemId: "drink", date: DAY1 }),
      source({ id: "a3", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a4", status: "PENDING", itemId: "drink", date: DAY2 }),
    ]);
    expect(groups[0]).toMatchObject({
      totalCount: 4,
      approvedCount: 3,
      pendingCount: 1,
      status: "pending",
    });
    const day1 = groups[0]?.allocations.find((a) => a.eventDateId === "d1");
    const day2 = groups[0]?.allocations.find((a) => a.eventDateId === "d2");
    expect(day1).toMatchObject({ count: 2, approvedCount: 2, pendingCount: 0 });
    expect(day2).toMatchObject({ count: 2, approvedCount: 1, pendingCount: 1 });
  });

  it("sorts allocations by event-date start, with the no-date allocation last", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", date: DAY2 }),
      source({ id: "a2", itemId: "drink", date: null }),
      source({ id: "a3", itemId: "drink", date: DAY1 }),
    ]);
    expect(groups[0]?.allocations.map((a) => a.allocationKey)).toEqual([
      "drink::d1",
      "drink::d2",
      "drink::no-date",
    ]);
    const noDate = groups[0]?.allocations.at(-1);
    expect(noDate).toMatchObject({ eventDateId: null, eventDateLabel: null });
  });

  it("returns an empty array for no records", () => {
    expect(groupAttendeeDetailItems([])).toEqual([]);
  });
});

describe("groupAttendeeDetailItems — last updated", () => {
  it("captures the most-recently-updated copy's timestamp + author per allocation", () => {
    const groups = groupAttendeeDetailItems([
      {
        id: "a1",
        status: "APPROVED",
        item: { id: "meal", name: "Meal", category: "VOUCHER" },
        eventDate: { id: "d1", name: "Show Day 1", startsAt: DAY1.startsAt },
        createdAt: "2026-06-10T09:00:00.000Z",
        updatedAt: "2026-06-11T10:00:00.000Z",
        createdBy: { firstName: "Lena", lastName: "Roth" },
      },
      {
        id: "a2",
        status: "PENDING",
        item: { id: "meal", name: "Meal", category: "VOUCHER" },
        eventDate: { id: "d1", name: "Show Day 1", startsAt: DAY1.startsAt },
        createdAt: "2026-06-12T09:00:00.000Z",
        updatedAt: "2026-06-12T16:20:00.000Z",
        createdBy: { firstName: "Jonas", lastName: "Marik" },
      },
    ]);
    const alloc = groups[0]?.allocations[0];
    expect(alloc?.lastUpdatedAt).toBe("2026-06-12T16:20:00.000Z");
    expect(alloc?.lastUpdatedBy).toBe("Jonas Marik");
  });

  it("falls back to createdAt and yields a null author when none is present", () => {
    const groups = groupAttendeeDetailItems([
      {
        id: "a1",
        status: "APPROVED",
        item: { id: "park", name: "Parking", category: "LOGISTICS" },
        eventDate: null,
        createdAt: "2026-06-10T09:00:00.000Z",
      },
    ]);
    const alloc = groups[0]?.allocations[0];
    expect(alloc?.lastUpdatedAt).toBe("2026-06-10T09:00:00.000Z");
    expect(alloc?.lastUpdatedBy).toBeNull();
  });

  it("leaves lastUpdated null when no timestamps are present", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", date: DAY1 }),
    ]);
    const alloc = groups[0]?.allocations[0];
    expect(alloc?.lastUpdatedAt).toBeNull();
    expect(alloc?.lastUpdatedBy).toBeNull();
  });
});

describe("getAttendeeDetailItemStatus", () => {
  it("is approved only when nothing is pending", () => {
    expect(
      getAttendeeDetailItemStatus({ approvedCount: 3, pendingCount: 0 }),
    ).toBe("approved");
    expect(
      getAttendeeDetailItemStatus({ approvedCount: 2, pendingCount: 1 }),
    ).toBe("pending");
  });
});

describe("summarizeAttendeeDetailItems", () => {
  it("sums active totals across parent groups (total = copies, not group count)", () => {
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY1 }),
      source({ id: "a2", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a3", status: "PENDING", itemId: "meal", date: DAY1 }),
      source({ id: "a4", status: "DECLINED", itemId: "meal", date: DAY1 }),
    ]);
    expect(summarizeAttendeeDetailItems(groups)).toEqual({
      items: 2,
      total: 3,
      approved: 2,
      pending: 1,
      // No copy is issued → all approved copies are issuable.
      issued: 0,
      issuable: 2,
    });
  });

  it("counts distinct item types as `items`, independent of copies and dates", () => {
    // One item type (drink) across two dates + three copies, plus one more type
    // (meal). That is 2 item types but 4 unit copies.
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", date: DAY1 }),
      source({ id: "a2", itemId: "drink", date: DAY1 }),
      source({ id: "a3", itemId: "drink", date: DAY2 }),
      source({ id: "a4", itemId: "meal", date: DAY1 }),
    ]);
    const summary = summarizeAttendeeDetailItems(groups);
    expect(summary.items).toBe(2);
    expect(summary.total).toBe(4);
  });

  it("is all-zero for an empty list", () => {
    expect(summarizeAttendeeDetailItems([])).toEqual({
      items: 0,
      total: 0,
      approved: 0,
      pending: 0,
      issued: 0,
      issuable: 0,
    });
  });

  it("sums issued vs issuable (approved, not-yet-issued) across groups (0035)", () => {
    const issuedAt = "2026-06-20T10:00:00.000Z";
    const groups = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY1 }),
      source({
        id: "a2",
        status: "APPROVED",
        itemId: "drink",
        date: DAY1,
        issuedAt,
      }),
      source({ id: "a3", status: "PENDING", itemId: "meal", date: DAY1 }),
      source({
        id: "a4",
        status: "APPROVED",
        itemId: "meal",
        date: DAY2,
        issuedAt,
      }),
    ]);
    const summary = summarizeAttendeeDetailItems(groups);
    // 2 approved-issued (a2, a4) vs 1 approved-not-issued (a1); pending is neither.
    expect(summary.issued).toBe(2);
    expect(summary.issuable).toBe(1);

    const drink = groups.find((g) => g.itemId === "drink");
    expect(drink).toMatchObject({ issuedCount: 1, issuableCount: 1 });
    const drinkDay1 = drink?.allocations[0];
    expect(drinkDay1).toMatchObject({ issuedCount: 1, issuableCount: 1 });
  });
});
