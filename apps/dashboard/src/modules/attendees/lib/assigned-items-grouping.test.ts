import { describe, expect, it } from "vitest";
import {
  canReduceVariantQuantity,
  getGroupStatus,
  getVariantKey,
  groupAssignedItems,
} from "@/modules/attendees/lib/assigned-items-grouping";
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
  it("groups same item + same date + same status into one item group and variant", () => {
    const groups = groupAssignedItems([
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

    expect(groups).toHaveLength(1);
    expect(groups[0]?.totalAssigned).toBe(2);
    expect(groups[0]?.variants).toHaveLength(1);
    expect(groups[0]?.variants[0]?.quantity).toBe(2);
    expect(groups[0]?.variants[0]?.records.map((c) => c.id)).toEqual([
      "a2",
      "a1",
    ]);
  });

  it("keeps the same item on different dates as variants within one item group", () => {
    const groups = groupAssignedItems([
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

    expect(groups).toHaveLength(1);
    expect(groups[0]?.variants.map((variant) => variant.contextId)).toEqual([
      "d1",
      "d2",
    ]);
    expect(groups[0]?.contextCount).toBe(2);
  });

  it("treats null event date as its own bucket", () => {
    const groups = groupAssignedItems([
      copy({ id: "a1", item: item("i1", "VIP credential"), eventDate: null }),
      copy({
        id: "a2",
        item: item("i1", "VIP credential"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.contexts.map((context) => context.contextId)).toEqual([
      "d1",
      null,
    ]);
  });

  it("excludes soft-deleted copies", () => {
    const groups = groupAssignedItems([
      copy({ id: "a1", item: item("i1", "Parking") }),
      copy({
        id: "a2",
        item: item("i1", "Parking"),
        deletedAt: "2026-06-02T00:00:00.000Z",
      }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.totalAssigned).toBe(1);
  });

  it("summarizes same item + same date + different statuses as one mixed context block", () => {
    const groups = groupAssignedItems([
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

    const group = groups[0];
    const context = group?.contexts[0];
    const summary = group?.statusSummary;
    expect(group?.status).toBe("MIXED");
    expect(context?.variants.map((variant) => variant.status)).toEqual([
      "PENDING",
      "APPROVED",
    ]);
    expect(context?.variants.map((variant) => variant.quantity)).toEqual([
      1, 2,
    ]);
    expect(summary?.total).toBe(3);
    expect(summary?.byStatus.APPROVED).toBe(2);
    expect(summary?.byStatus.PENDING).toBe(1);
    expect(summary?.dominant).toBe("APPROVED");
    expect(summary?.mixed).toBe(true);
  });

  it("derives issue and downloadable summaries only from mock data", () => {
    const groups = groupAssignedItems([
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

    expect(groups[0]?.issuedDataAvailable).toBe(true);
    expect(groups[0]?.totalIssued).toBe(1);
    expect(groups[0]?.issueSummary).toEqual({
      issuedCount: 1,
      total: 2,
      latest: {
        issuedAt: "2026-06-15T09:00:00.000Z",
        issuedByName: "Jules R.",
      },
    });
    expect(groups[0]?.downloadableSummary).toEqual({
      availableCount: 1,
      total: 2,
    });
  });

  it("returns no issue/downloadable summary when no copy carries mock data", () => {
    const groups = groupAssignedItems([
      copy({ id: "a1", item: item("i1", "Weekend Ticket") }),
    ]);
    expect(groups[0]?.issuedDataAvailable).toBe(false);
    expect(groups[0]?.issueSummary).toBeNull();
    expect(groups[0]?.downloadableSummary).toBeNull();
  });

  it("sorts groups and variants deterministically", () => {
    const groups = groupAssignedItems([
      copy({
        id: "a1",
        item: item("i2", "Weekend Ticket", "Ticket"),
        eventDate: date("d2", "2026-06-21T12:00:00.000Z"),
      }),
      copy({
        id: "a3",
        item: item("i1", "Backstage Wristband", "Access"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
      copy({
        id: "a2",
        item: item("i2", "Weekend Ticket", "Ticket"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);
    expect(groups.map((group) => group.item.name)).toEqual([
      "Backstage Wristband",
      "Weekend Ticket",
    ]);
    expect(groups[1]?.variants.map((variant) => variant.contextId)).toEqual([
      "d1",
      "d2",
    ]);
  });
});

describe("getVariantKey", () => {
  it("uses item id, context id, and status, not display label", () => {
    expect(
      getVariantKey({
        itemId: "item-1",
        contextId: "date-1",
        status: "APPROVED",
      }),
    ).toBe("item-1::date-1::APPROVED");
  });

  it("adds the issued bucket only when issued data exists", () => {
    expect(
      getVariantKey({
        itemId: "item-1",
        contextId: null,
        status: "APPROVED",
        issuedBucket: "issued",
      }),
    ).toBe("item-1::no-date::APPROVED::issued");
  });
});

describe("getGroupStatus", () => {
  it("returns one status when every record has the same status", () => {
    expect(
      getGroupStatus([
        copy({ id: "a1", item: item("i1", "VIP"), status: "APPROVED" }),
        copy({ id: "a2", item: item("i1", "VIP"), status: "APPROVED" }),
      ]),
    ).toBe("APPROVED");
  });

  it("returns MIXED when statuses differ", () => {
    expect(
      getGroupStatus([
        copy({ id: "a1", item: item("i1", "VIP"), status: "APPROVED" }),
        copy({ id: "a2", item: item("i1", "VIP"), status: "PENDING" }),
      ]),
    ).toBe("MIXED");
  });
});

describe("canReduceVariantQuantity", () => {
  it("selects records from the exact variant, newest unissued first", () => {
    const [group] = groupAssignedItems([
      copy({
        id: "old",
        createdAt: "2026-06-01T00:00:00.000Z",
        item: item("i1", "Meal voucher"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
      copy({
        id: "new",
        createdAt: "2026-06-03T00:00:00.000Z",
        item: item("i1", "Meal voucher"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);
    const variant = group?.variants[0];
    if (!variant) throw new Error("variant missing");

    expect(canReduceVariantQuantity(variant, 1)).toEqual({
      ok: true,
      removableRecordIds: ["new"],
      minQuantity: 0,
    });
  });

  it("blocks reduction below issued count only when issued data exists", () => {
    const [group] = groupAssignedItems([
      copy({
        id: "issued",
        item: item("i1", "Meal voucher"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
        issue: {
          issuedAt: "2026-06-15T09:00:00.000Z",
          issuedByName: "Jules R.",
        },
      }),
      copy({
        id: "free",
        item: item("i1", "Meal voucher"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z"),
      }),
    ]);
    const issuedVariant = group?.variants.find((variant) => variant.issued > 0);
    if (!issuedVariant) throw new Error("issued variant missing");

    expect(canReduceVariantQuantity(issuedVariant, 0)).toEqual({
      ok: false,
      minQuantity: 1,
      message: "Cannot reduce below 1 because 1 unit is already issued.",
    });
  });
});
