import { describe, expect, it } from "vitest";
import { eligibleCopyIdsForAction } from "@/modules/attendees/lib/assigned-items-approval";
import type {
  AssignedItemCopy,
  AssignedItemStatus,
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
