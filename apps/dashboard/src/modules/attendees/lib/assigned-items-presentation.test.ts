import { describe, expect, it } from "vitest";
import { NO_EVENT_DATE_KEY } from "@/modules/attendees/lib/assigned-items-constants";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";
import {
  canReduceAllocationQuantity,
  getAllocationChipLabel,
  getCollapsedChips,
  getExpandedAllocationRows,
  getGroupStatusDisplay,
  getIssuedSummaryLabel,
  getRemovableCounts,
  planAllocationSave,
  removableCopyIds,
} from "@/modules/attendees/lib/assigned-items-presentation";
import type {
  AssignedItemCopy,
  AssignedItemsCapabilities,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

const TZ = "America/New_York";

const ISSUING_ON: AssignedItemsCapabilities = {
  canApproveAssignments: false,
  canManageApprovals: false,
  issuingEnabled: true,
  downloadEnabled: false,
};
const ISSUING_OFF: AssignedItemsCapabilities = {
  ...ISSUING_ON,
  issuingEnabled: false,
};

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

const issue = {
  issuedAt: "2026-06-15T09:00:00.000Z",
  issuedByName: "Jules R.",
};

const copy = (
  overrides: Partial<GroupableAssignedItem> &
    Pick<GroupableAssignedItem, "id" | "item">,
): GroupableAssignedItem => ({
  status: "APPROVED",
  createdAt: "2026-06-01T00:00:00.000Z",
  eventDate: null,
  ...overrides,
});

/** A Meal voucher group on three dates: pending, not-issued, issued. */
const mixedFulfilmentGroup = () =>
  groupAssignedItems([
    copy({
      id: "issued-19",
      item: item("meal", "Meal voucher", "Meal"),
      eventDate: date("d19", "2026-06-19T12:00:00.000Z", "Jun 19"),
      issue,
    }),
    copy({
      id: "open-20",
      item: item("meal", "Meal voucher", "Meal"),
      eventDate: date("d20", "2026-06-20T12:00:00.000Z", "Jun 20"),
    }),
    copy({
      id: "pending-21",
      status: "PENDING",
      item: item("meal", "Meal voucher", "Meal"),
      eventDate: date("d21", "2026-06-21T12:00:00.000Z", "Jun 21"),
    }),
  ])[0];

describe("getAllocationChipLabel", () => {
  it("uses the named date when present", () => {
    expect(
      getAllocationChipLabel(
        { eventDate: date("d1", "2026-06-20T12:00:00.000Z", "Sat Jun 20") },
        TZ,
      ),
    ).toBe("Sat Jun 20");
  });

  it("returns null for the not-date-specific context (no fake label)", () => {
    expect(getAllocationChipLabel({ eventDate: null }, TZ)).toBeNull();
  });
});

describe("getCollapsedChips", () => {
  it("emits a chip per date with count and pending flag", () => {
    const group = mixedFulfilmentGroup();
    if (!group) throw new Error("expected group");
    const { chips, moreCount } = getCollapsedChips(group, TZ, { max: 8 });
    expect(chips).toHaveLength(3);
    expect(moreCount).toBe(0);
    const pendingChip = chips.find((chip) => chip.dateLabel === "Jun 21");
    expect(pendingChip?.pending).toBe(true);
    expect(pendingChip?.count).toBe(1);
    expect(chips.find((chip) => chip.dateLabel === "Jun 19")?.pending).toBe(
      false,
    );
  });

  it("caps chips and reports the overflow count", () => {
    const copies = Array.from({ length: 17 }, (_, index) =>
      copy({
        id: `c${index}`,
        item: item("meal", "Meal voucher", "Meal"),
        eventDate: date(
          `d${index}`,
          `2026-06-${String(index + 1).padStart(2, "0")}T12:00:00.000Z`,
          `Jun ${index + 1}`,
        ),
      }),
    );
    const group = groupAssignedItems(copies)[0];
    if (!group) throw new Error("expected group");
    const { chips, moreCount } = getCollapsedChips(group, TZ, { max: 3 });
    expect(chips).toHaveLength(3);
    expect(moreCount).toBe(14);
  });

  it("produces no chips for a not-date-specific group", () => {
    const group = groupAssignedItems([
      copy({ id: "n1", item: item("vip", "VIP Wristband", "Wristband") }),
    ])[0];
    if (!group) throw new Error("expected group");
    expect(getCollapsedChips(group, TZ).chips).toHaveLength(0);
  });
});

describe("getExpandedAllocationRows", () => {
  it("orders rows by operational priority then date", () => {
    const group = mixedFulfilmentGroup();
    if (!group) throw new Error("expected group");
    const rows = getExpandedAllocationRows(group, TZ);
    expect(rows.map((row) => row.contextId)).toEqual(["d21", "d20", "d19"]);
    expect(rows[0]?.hasPending).toBe(true);
    expect(rows[2]?.issued).toBe(1);
  });

  it("sorts partially-issued before fully-issued (pending → none → partial → full)", () => {
    const mealOn = (id: string, startsAt: string) => ({
      id,
      item: item("meal", "Meal voucher", "Meal"),
      eventDate: date(id, startsAt, id),
    });
    const group = groupAssignedItems([
      // d-full: 1 copy, issued (fully issued)
      copy({
        ...mealOn("d-full", "2026-06-19T12:00:00.000Z"),
        id: "f1",
        issue,
      }),
      // d-partial: 2 copies, 1 issued (partial)
      copy({
        ...mealOn("d-part", "2026-06-20T12:00:00.000Z"),
        id: "p1",
        issue,
      }),
      copy({ ...mealOn("d-part", "2026-06-20T12:00:00.000Z"), id: "p2" }),
      // d-open: 1 copy, not issued
      copy({ ...mealOn("d-open", "2026-06-21T12:00:00.000Z"), id: "o1" }),
      // d-pending: 1 copy, pending
      copy({
        ...mealOn("d-pend", "2026-06-22T12:00:00.000Z"),
        id: "pd1",
        status: "PENDING",
      }),
    ])[0];
    if (!group) throw new Error("expected group");
    const rows = getExpandedAllocationRows(group, TZ);
    expect(rows.map((row) => row.contextId)).toEqual([
      "d-pend",
      "d-open",
      "d-part",
      "d-full",
    ]);
  });

  it("locks fully-issued rows and leaves them non-editable", () => {
    const group = mixedFulfilmentGroup();
    if (!group) throw new Error("expected group");
    const rows = getExpandedAllocationRows(group, TZ);
    const issued = rows.find((row) => row.contextId === "d19");
    expect(issued?.locked).toBe(true);
    expect(issued?.editable).toBe(false);
    const open = rows.find((row) => row.contextId === "d20");
    expect(open?.locked).toBe(false);
    expect(open?.editable).toBe(true);
  });

  it("renders a single non-date row with a null label", () => {
    const group = groupAssignedItems([
      copy({ id: "n1", item: item("vip", "VIP Wristband", "Wristband") }),
      copy({ id: "n2", item: item("vip", "VIP Wristband", "Wristband") }),
    ])[0];
    if (!group) throw new Error("expected group");
    const rows = getExpandedAllocationRows(group, TZ);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.isDateSpecific).toBe(false);
    expect(rows[0]?.dateLabel).toBeNull();
    expect(rows[0]?.contextKey).toBe(NO_EVENT_DATE_KEY);
    expect(rows[0]?.quantity).toBe(2);
  });
});

describe("getGroupStatusDisplay", () => {
  it("reports a single status when uniform", () => {
    const group = groupAssignedItems([
      copy({ id: "a1", item: item("i", "Ticket") }),
      copy({ id: "a2", item: item("i", "Ticket") }),
    ])[0];
    if (!group) throw new Error("expected group");
    expect(getGroupStatusDisplay(group)).toEqual({
      kind: "single",
      status: "APPROVED",
    });
  });

  it("derives 'pending review' from an approved + pending mix", () => {
    const group = groupAssignedItems([
      copy({ id: "a1", item: item("i", "Ticket") }),
      copy({ id: "a2", item: item("i", "Ticket") }),
      copy({ id: "p1", status: "PENDING", item: item("i", "Ticket") }),
    ])[0];
    if (!group) throw new Error("expected group");
    expect(getGroupStatusDisplay(group)).toEqual({
      kind: "pendingReview",
      pending: 1,
      approved: 2,
    });
  });

  it("falls back to mixed for three+ statuses", () => {
    const group = groupAssignedItems([
      copy({ id: "a1", item: item("i", "Ticket") }),
      copy({ id: "p1", status: "PENDING", item: item("i", "Ticket") }),
      copy({ id: "d1", status: "DECLINED", item: item("i", "Ticket") }),
    ])[0];
    if (!group) throw new Error("expected group");
    expect(getGroupStatusDisplay(group)).toEqual({ kind: "mixed" });
  });
});

describe("getIssuedSummaryLabel", () => {
  it("is null when issuing is disabled (production gate)", () => {
    const group = mixedFulfilmentGroup();
    if (!group) throw new Error("expected group");
    expect(getIssuedSummaryLabel(group, ISSUING_OFF)).toBeNull();
  });

  it("reports partial / all / none issued when issuing is on", () => {
    const group = mixedFulfilmentGroup();
    if (!group) throw new Error("expected group");
    expect(getIssuedSummaryLabel(group, ISSUING_ON)).toEqual({
      kind: "partial",
      issued: 1,
      total: 3,
    });

    const allIssued = groupAssignedItems([
      copy({ id: "i1", item: item("p", "Parking"), issue }),
      copy({ id: "i2", item: item("p", "Parking"), issue }),
    ])[0];
    if (!allIssued) throw new Error("expected group");
    expect(getIssuedSummaryLabel(allIssued, ISSUING_ON)).toEqual({
      kind: "all",
    });
  });

  it("reports 'none' for an unissued group when issuing is on", () => {
    const group = groupAssignedItems([
      copy({ id: "n1", item: item("w", "VIP Wristband", "Wristband") }),
    ])[0];
    if (!group) throw new Error("expected group");
    expect(getIssuedSummaryLabel(group, ISSUING_ON)).toEqual({ kind: "none" });
  });
});

describe("canReduceAllocationQuantity", () => {
  const records: AssignedItemCopy[] = [
    { id: "old", status: "APPROVED", createdAt: "2026-06-01T00:00:00.000Z" },
    {
      id: "issued-a",
      status: "APPROVED",
      createdAt: "2026-06-02T00:00:00.000Z",
      issue,
    },
    {
      id: "issued-b",
      status: "APPROVED",
      createdAt: "2026-06-03T00:00:00.000Z",
      issue,
    },
  ];
  const allocation = {
    quantity: 3,
    issued: 2,
    issuedDataAvailable: true,
    records,
  };

  it("allows reducing down to the issued floor, removing newest unissued first", () => {
    const result = canReduceAllocationQuantity(allocation, 2);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.removableRecordIds).toEqual(["old"]);
  });

  it("blocks reducing below the issued count", () => {
    const result = canReduceAllocationQuantity(allocation, 1);
    expect(result.ok).toBe(false);
    expect(result.minQuantity).toBe(2);
  });

  it("removes everything when no issue data exists", () => {
    const result = canReduceAllocationQuantity(
      {
        quantity: 2,
        issued: 0,
        issuedDataAvailable: false,
        records: [
          {
            id: "x",
            status: "APPROVED",
            createdAt: "2026-06-01T00:00:00.000Z",
          },
          {
            id: "y",
            status: "APPROVED",
            createdAt: "2026-06-02T00:00:00.000Z",
          },
        ],
      },
      0,
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.removableRecordIds).toEqual(["y", "x"]);
  });
});

describe("planAllocationSave", () => {
  it("assigns the delta for an increased date and skips unchanged dates", () => {
    const group = groupAssignedItems([
      copy({
        id: "a1",
        item: item("meal", "Meal voucher", "Meal"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z", "Sat Jun 20"),
      }),
      copy({
        id: "b1",
        item: item("meal", "Meal voucher", "Meal"),
        eventDate: date("d2", "2026-06-21T12:00:00.000Z", "Sun Jun 21"),
      }),
    ])[0];
    if (!group) throw new Error("expected group");
    const plan = planAllocationSave(
      group,
      new Map([
        ["d1", 3],
        ["d2", 1],
      ]),
      { approvalEnabled: true },
    );
    expect(plan.addedCount).toBe(2);
    expect(plan.removedCount).toBe(0);
    expect(plan.toAssign).toEqual([
      { itemId: "meal", eventDateId: "d1", quantity: 2, status: "PENDING" },
    ]);
  });

  it("removes copies for a decreased date", () => {
    const group = groupAssignedItems([
      copy({
        id: "a1",
        createdAt: "2026-06-01T00:00:00.000Z",
        item: item("meal", "Meal voucher", "Meal"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z", "Sat Jun 20"),
      }),
      copy({
        id: "a2",
        createdAt: "2026-06-02T00:00:00.000Z",
        item: item("meal", "Meal voucher", "Meal"),
        eventDate: date("d1", "2026-06-20T12:00:00.000Z", "Sat Jun 20"),
      }),
    ])[0];
    if (!group) throw new Error("expected group");
    const plan = planAllocationSave(group, new Map([["d1", 1]]), {
      approvalEnabled: true,
    });
    expect(plan.toAssign).toHaveLength(0);
    expect(plan.removedCount).toBe(1);
    expect(plan.toRemove).toEqual([{ id: "a2" }]);
  });
});

describe("getRemovableCounts / removableCopyIds", () => {
  it("protects issued copies from removal", () => {
    const group = mixedFulfilmentGroup();
    if (!group) throw new Error("expected group");
    expect(getRemovableCounts(group)).toEqual({
      removable: 2,
      issued: 1,
      total: 3,
    });
    expect(removableCopyIds(group).sort()).toEqual(["open-20", "pending-21"]);
  });
});
