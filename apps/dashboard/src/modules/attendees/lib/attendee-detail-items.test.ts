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
  color?: string | null;
  icon?: string | null;
  date?: { id: string; name: string; startsAt: string } | null;
}): DetailItemSource => ({
  id: over.id,
  status: over.status ?? "APPROVED",
  item: {
    id: over.itemId,
    name: over.name ?? over.itemId,
    category: over.category ?? "VOUCHER",
    color: over.color ?? null,
    icon: over.icon ?? null,
  },
  eventDate: over.date ?? null,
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
  it("collapses repeated copies of the same item + date into one row", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", name: "Drink Tokens", date: DAY2 }),
      source({ id: "a2", itemId: "drink", name: "Drink Tokens", date: DAY2 }),
      source({ id: "a3", itemId: "drink", name: "Drink Tokens", date: DAY2 }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: "drink::d2",
      itemId: "drink",
      eventDateId: "d2",
      name: "Drink Tokens",
      count: 3,
      approvedCount: 3,
      pendingCount: 0,
      status: "approved",
      quantity: "3×",
      meta: ["VOUCHER", "Show Day 2"],
    });
    expect(rows[0]?.detail).toBeUndefined();
    expect(rows[0]?.records).toHaveLength(3);
  });

  it("omits the quantity badge for a singleton group", () => {
    const rows = groupAttendeeDetailItems([
      source({
        id: "a1",
        itemId: "vip",
        name: "VIP Wristband",
        category: "ACCESS",
      }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.count).toBe(1);
    expect(rows[0]?.quantity).toBeUndefined();
  });

  it("does NOT merge different items that share a display name", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "item-A", name: "Wristband", date: DAY1 }),
      source({ id: "a2", itemId: "item-B", name: "Wristband", date: DAY1 }),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.itemId).sort()).toEqual(["item-A", "item-B"]);
  });

  it("does NOT merge the same item on different event dates", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", name: "Drink Tokens", date: DAY1 }),
      source({ id: "a2", itemId: "drink", name: "Drink Tokens", date: DAY2 }),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.eventDateId)).toEqual(["d1", "d2"]);
  });

  it("separates date-scoped copies from no-date copies of the same item", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", itemId: "drink", name: "Drink Tokens", date: DAY1 }),
      source({ id: "a2", itemId: "drink", name: "Drink Tokens", date: null }),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.id).sort()).toEqual([
      "drink::d1",
      "drink::no-date",
    ]);
  });

  it("computes approved/pending counts and partial detail for a mixed group", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a2", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a3", status: "PENDING", itemId: "drink", date: DAY2 }),
    ]);
    expect(rows[0]).toMatchObject({
      count: 3,
      approvedCount: 2,
      pendingCount: 1,
      status: "pending",
      detail: "1 pending",
    });
  });

  it("marks an all-pending group pending with no partial detail", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", status: "PENDING", itemId: "drink", date: DAY2 }),
      source({ id: "a2", status: "PENDING", itemId: "drink", date: DAY2 }),
    ]);
    expect(rows[0]).toMatchObject({ status: "pending", pendingCount: 2 });
    expect(rows[0]?.detail).toBeUndefined();
  });

  it("excludes DECLINED and REVOKED copies from counts (active convention)", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a2", status: "DECLINED", itemId: "drink", date: DAY2 }),
      source({ id: "a3", status: "REVOKED", itemId: "drink", date: DAY2 }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      count: 1,
      approvedCount: 1,
      pendingCount: 0,
    });
    expect(rows[0]?.records).toHaveLength(1);
  });

  it("drops a group whose copies are all declined/revoked", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", status: "DECLINED", itemId: "ghost", date: DAY1 }),
      source({ id: "a2", status: "REVOKED", itemId: "ghost", date: DAY1 }),
    ]);
    expect(rows).toEqual([]);
  });

  it("returns an empty array for no records", () => {
    expect(groupAttendeeDetailItems([])).toEqual([]);
  });

  it("sorts rows by category, then name, then event-date start", () => {
    const rows = groupAttendeeDetailItems([
      source({
        id: "a1",
        itemId: "drink",
        name: "Drink Tokens",
        category: "VOUCHER",
        date: DAY2,
      }),
      source({
        id: "a2",
        itemId: "drink",
        name: "Drink Tokens",
        category: "VOUCHER",
        date: DAY1,
      }),
      source({
        id: "a3",
        itemId: "vip",
        name: "VIP Wristband",
        category: "ACCESS",
      }),
    ]);
    // ACCESS sorts before VOUCHER; within VOUCHER, Day 1 before Day 2.
    expect(rows.map((row) => row.id)).toEqual([
      "vip::no-date",
      "drink::d1",
      "drink::d2",
    ]);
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
    expect(
      getAttendeeDetailItemStatus({ approvedCount: 0, pendingCount: 2 }),
    ).toBe("pending");
  });
});

describe("summarizeAttendeeDetailItems", () => {
  it("sums active totals across groups (total = copies, not row count)", () => {
    const rows = groupAttendeeDetailItems([
      source({ id: "a1", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a2", status: "APPROVED", itemId: "drink", date: DAY2 }),
      source({ id: "a3", status: "PENDING", itemId: "meal", date: DAY1 }),
      source({ id: "a4", status: "DECLINED", itemId: "meal", date: DAY1 }),
    ]);
    expect(summarizeAttendeeDetailItems(rows)).toEqual({
      total: 3,
      approved: 2,
      pending: 1,
    });
  });

  it("is all-zero for an empty list", () => {
    expect(summarizeAttendeeDetailItems([])).toEqual({
      total: 0,
      approved: 0,
      pending: 0,
    });
  });
});
