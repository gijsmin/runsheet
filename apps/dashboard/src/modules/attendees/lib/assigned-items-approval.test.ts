import { describe, expect, it } from "vitest";
import {
  eligibleCopyIdsForAction,
  sortOverviewPreviewRows,
} from "@/modules/attendees/lib/assigned-items-approval";
import type {
  AssignedItemCopy,
  AssignedItemGroupRow,
  AssignedItemStatus,
  StatusSummary,
} from "@/modules/attendees/lib/assigned-items-types";

const copy = (id: string, status: AssignedItemStatus): AssignedItemCopy => ({
  id,
  status,
  createdAt: "2026-06-01T00:00:00.000Z",
});

const ALL = [
  copy("p", "PENDING"),
  copy("a", "APPROVED"),
  copy("d", "DECLINED"),
  copy("r", "REVOKED"),
];

describe("eligibleCopyIdsForAction", () => {
  it("approve targets pending + declined (not approved, not revoked)", () => {
    expect(eligibleCopyIdsForAction(ALL, "approve")).toEqual(["p", "d"]);
  });

  it("decline targets pending + approved (not declined, not revoked)", () => {
    expect(eligibleCopyIdsForAction(ALL, "decline")).toEqual(["p", "a"]);
  });

  it("revoke targets every non-revoked copy", () => {
    expect(eligibleCopyIdsForAction(ALL, "revoke")).toEqual(["p", "a", "d"]);
  });

  it("revoke does not target issued copies", () => {
    expect(
      eligibleCopyIdsForAction(
        [
          {
            ...copy("issued", "APPROVED"),
            issue: {
              issuedAt: "2026-06-01T10:00:00.000Z",
              issuedByName: "Jules R.",
            },
          },
          copy("unissued", "APPROVED"),
        ],
        "revoke",
      ),
    ).toEqual(["unissued"]);
  });

  it("restore targets only revoked copies", () => {
    expect(eligibleCopyIdsForAction(ALL, "restore")).toEqual(["r"]);
  });

  it("returns an empty list when nothing is eligible", () => {
    expect(
      eligibleCopyIdsForAction([copy("a", "APPROVED")], "approve"),
    ).toEqual([]);
    expect(eligibleCopyIdsForAction([], "revoke")).toEqual([]);
  });

  // Exact task scenario: a grouped row mixing pending + approved + declined
  // (no revoked). Each action targets only its eligible copies; restore is
  // empty here, so the hook would no-op (no mutation call).
  it("selects the right ids for a mixed pending/approved/declined group", () => {
    const mixed = [
      copy("p", "PENDING"),
      copy("a", "APPROVED"),
      copy("d", "DECLINED"),
    ];
    expect(eligibleCopyIdsForAction(mixed, "approve")).toEqual(["p", "d"]);
    expect(eligibleCopyIdsForAction(mixed, "decline")).toEqual(["p", "a"]);
    expect(eligibleCopyIdsForAction(mixed, "revoke")).toEqual(["p", "a", "d"]);
    expect(eligibleCopyIdsForAction(mixed, "restore")).toEqual([]);
  });
});

const summary = (byStatus: StatusSummary["byStatus"]): StatusSummary => {
  const total =
    byStatus.PENDING + byStatus.APPROVED + byStatus.DECLINED + byStatus.REVOKED;
  const dominant = (
    ["PENDING", "APPROVED", "DECLINED", "REVOKED"] as AssignedItemStatus[]
  ).reduce((best, status) =>
    byStatus[status] > byStatus[best] ? status : best,
  );
  return {
    total,
    byStatus,
    dominant,
    mixed: Object.values(byStatus).filter((count) => count > 0).length > 1,
  };
};

const row = (
  key: string,
  byStatus: StatusSummary["byStatus"],
): AssignedItemGroupRow => {
  const statusSummary = summary(byStatus);
  return {
    key,
    item: { id: `item-${key}`, name: key, category: "Access" },
    eventDate: null,
    quantity: statusSummary.total,
    totalAssigned: statusSummary.total,
    totalIssued: 0,
    issuedDataAvailable: false,
    contextCount: 1,
    status: statusSummary.mixed ? "MIXED" : statusSummary.dominant,
    variants: [],
    contexts: [],
    copies: [],
    records: [],
    statusSummary,
    issueSummary: null,
    downloadableSummary: null,
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
    assignedByName: null,
  };
};

const counts = (
  partial: Partial<StatusSummary["byStatus"]>,
): StatusSummary["byStatus"] => ({
  PENDING: 0,
  APPROVED: 0,
  DECLINED: 0,
  REVOKED: 0,
  ...partial,
});

describe("sortOverviewPreviewRows", () => {
  it("orders pending → approved → declined and preserves input order within a rank", () => {
    const declined = row("declined", counts({ DECLINED: 1 }));
    const approved1 = row("approved1", counts({ APPROVED: 1 }));
    const pending = row("pending", counts({ PENDING: 1 }));
    const approved2 = row("approved2", counts({ APPROVED: 2 }));

    const sorted = sortOverviewPreviewRows([
      declined,
      approved1,
      pending,
      approved2,
    ]);

    expect(sorted.map((r) => r.key)).toEqual([
      "pending",
      "approved1",
      "approved2",
      "declined",
    ]);
  });

  it("ranks a mixed row by its most urgent present status", () => {
    const mixed = row("mixed", counts({ PENDING: 1, APPROVED: 1 }));
    const approved = row("approved", counts({ APPROVED: 3 }));

    expect(
      sortOverviewPreviewRows([approved, mixed]).map((r) => r.key),
    ).toEqual(["mixed", "approved"]);
  });

  it("does not mutate the input array", () => {
    const input = [
      row("approved", counts({ APPROVED: 1 })),
      row("pending", counts({ PENDING: 1 })),
    ];
    const before = input.map((r) => r.key);
    sortOverviewPreviewRows(input);
    expect(input.map((r) => r.key)).toEqual(before);
  });
});
