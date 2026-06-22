import { describe, expect, it } from "vitest";
import type { DetailItemSource } from "@/modules/attendees/lib/attendee-detail-items";
import {
  buildCheckInItems,
  canIssueRow,
  getCheckInItemIssue,
  getCheckInItemLockReason,
} from "./check-in-items";

const copy = (
  id: string,
  itemId: string,
  name: string,
  dateId: string | null,
  issued: boolean,
  status: DetailItemSource["status"] = "APPROVED",
): DetailItemSource => ({
  id,
  status,
  item: { id: itemId, name },
  eventDate: dateId
    ? { id: dateId, startsAt: dateId === "d1" ? "2026-06-19" : "2026-06-20" }
    : null,
  issuedAt: issued ? "2026-06-19T08:00:00Z" : null,
});

const records: DetailItemSource[] = [
  copy("c1", "i1", "Wristband", null, true),
  copy("c2", "i2", "Meal", "d1", true),
  copy("c3", "i2", "Meal", "d1", false),
  copy("c4", "i2", "Meal", "d2", false),
];

const byItem = (rows: ReturnType<typeof buildCheckInItems>["rows"]) =>
  new Map(rows.map((row) => [row.itemId, row]));

describe("buildCheckInItems", () => {
  it("scopes to the active date and summarises other-date copies", () => {
    const view = buildCheckInItems(records, {
      activeDateId: "d1",
      single: false,
    });
    const rows = byItem(view.rows);

    expect(rows.get("i1")).toMatchObject({
      assigned: 1,
      issued: 1,
      issuable: 0,
      revoked: 0,
      scope: "event-level",
    });
    expect(rows.get("i2")).toMatchObject({
      assigned: 2,
      issued: 1,
      issuable: 1,
      scope: "active-date",
      issuableRecordIds: ["c3"],
    });
    // The day-2 Meal copy is out of the active-date scope.
    expect(view.otherDateCount).toBe(1);
    expect(view.issuableTotal).toBe(1);
    expect(view.issuableRecordIds).toEqual(["c3"]);
  });

  it("includes every copy for single-date events", () => {
    const view = buildCheckInItems(records, {
      activeDateId: null,
      single: true,
    });
    expect(view.otherDateCount).toBe(0);
    expect(byItem(view.rows).get("i2")).toMatchObject({
      assigned: 3,
      issued: 1,
      issuable: 2,
    });
    expect(view.issuableTotal).toBe(2);
  });

  it("tracks pending copies as approve-&-issue targets, not direct issue targets", () => {
    const view = buildCheckInItems(
      [
        copy("p1", "i9", "Crew wristband", null, false, "PENDING"),
        copy("p2", "i9", "Crew wristband", null, false, "PENDING"),
      ],
      { activeDateId: null, single: true },
    );
    expect(byItem(view.rows).get("i9")).toMatchObject({
      assigned: 2,
      issuable: 0,
      issued: 0,
      pending: 2,
      revoked: 0,
      pendingRecordIds: ["p1", "p2"],
      issuableRecordIds: [],
    });
    // Pending copies are never direct issue targets...
    expect(view.issuableTotal).toBe(0);
    expect(view.issuableRecordIds).toEqual([]);
    // ...but are exposed for "Approve & issue all".
    expect(view.pendingRecordIds).toEqual(["p1", "p2"]);
  });

  it("surfaces in-scope revoked copies as a locked row, excluding them from issuable", () => {
    const view = buildCheckInItems(
      [
        copy("a1", "i1", "VIP wristband", null, false), // approved/issuable
        copy("r1", "i2", "Backstage credential", null, false, "REVOKED"),
        copy("r2", "i2", "Backstage credential", null, false, "REVOKED"),
      ],
      { activeDateId: null, single: true },
    );
    const rows = byItem(view.rows);

    expect(rows.get("i1")).toMatchObject({ issuable: 1, revoked: 0 });
    // The fully-revoked item appears as its own zero-issuable row.
    expect(rows.get("i2")).toMatchObject({
      assigned: 0,
      issuable: 0,
      issued: 0,
      pending: 0,
      revoked: 2,
      issuableRecordIds: [],
    });
    // Revoked copies never count toward issue-all.
    expect(view.issuableTotal).toBe(1);
    expect(view.issuableRecordIds).toEqual(["a1"]);
  });

  it("merges revoked copies into an item that still has active copies", () => {
    const view = buildCheckInItems(
      [
        copy("a1", "i1", "Meal", "d1", false),
        copy("x1", "i1", "Meal", "d1", false, "REVOKED"),
      ],
      { activeDateId: "d1", single: false },
    );
    expect(byItem(view.rows).get("i1")).toMatchObject({
      assigned: 1,
      issuable: 1,
      revoked: 1,
    });
  });

  it("does not surface revoked copies that fall outside the active date", () => {
    const view = buildCheckInItems(
      [copy("x1", "i1", "Meal", "d2", false, "REVOKED")],
      { activeDateId: "d1", single: false },
    );
    expect(view.rows).toHaveLength(0);
  });

  it("does not count declined copies anywhere", () => {
    const view = buildCheckInItems(
      [copy("d1", "i1", "Press pass", null, false, "DECLINED")],
      { activeDateId: null, single: true },
    );
    expect(view.rows).toHaveLength(0);
    expect(view.issuableTotal).toBe(0);
  });
});

const row = (over: {
  issuable?: number;
  issued?: number;
  pending?: number;
  revoked?: number;
}) => {
  const issuable = over.issuable ?? 0;
  const issued = over.issued ?? 0;
  const pending = over.pending ?? 0;
  const revoked = over.revoked ?? 0;
  return {
    issuable,
    issued,
    pending,
    revoked,
    issuableRecordIds: Array.from({ length: issuable }, (_, i) => `a${i}`),
    pendingRecordIds: Array.from({ length: pending }, (_, i) => `p${i}`),
    issuedRecordIds: Array.from({ length: issued }, (_, i) => `d${i}`),
  };
};

/** Operator profiles: issue-only, issue+approve, read-only. */
const ISSUER = { canIssue: true, canApprove: false };
const APPROVER = { canIssue: true, canApprove: true };
const VIEWER = { canIssue: false, canApprove: false };

describe("canIssueRow", () => {
  it("is true with the issue permission and approved-unissued copies", () => {
    expect(canIssueRow(row({ issuable: 2 }), ISSUER)).toBe(true);
  });

  it("is false without the issue permission, even when items are approved", () => {
    expect(canIssueRow(row({ issuable: 2 }), VIEWER)).toBe(false);
  });

  it("treats a pending-only row as issuable only when the operator can approve", () => {
    expect(canIssueRow(row({ pending: 1 }), APPROVER)).toBe(true);
    expect(canIssueRow(row({ pending: 1 }), ISSUER)).toBe(false);
  });

  it("is false when nothing is issuable", () => {
    expect(canIssueRow(row({ issued: 1 }), APPROVER)).toBe(false);
  });
});

describe("getCheckInItemLockReason", () => {
  it("reports no lock for an issuable row", () => {
    expect(getCheckInItemLockReason(row({ issuable: 2 }), ISSUER)).toBeNull();
  });

  it("reports no lock for a fully-issued row (undo is still allowed)", () => {
    expect(getCheckInItemLockReason(row({ issued: 2 }), ISSUER)).toBeNull();
  });

  it("does not lock a pending row the operator can approve & issue", () => {
    expect(getCheckInItemLockReason(row({ pending: 1 }), APPROVER)).toBeNull();
  });

  it("locks a pending-only row as `pending` without approve permission", () => {
    expect(getCheckInItemLockReason(row({ pending: 1 }), ISSUER)).toBe(
      "pending",
    );
  });

  it("locks a revoked-only row as `revoked`", () => {
    expect(getCheckInItemLockReason(row({ revoked: 1 }), APPROVER)).toBe(
      "revoked",
    );
  });

  it("stays actionable (Issue) for a mixed approved+pending row rather than locking", () => {
    expect(
      getCheckInItemLockReason(row({ issuable: 1, pending: 1 }), ISSUER),
    ).toBeNull();
  });

  it("locks an otherwise-issuable row as `no-permission` without the issue permission", () => {
    expect(getCheckInItemLockReason(row({ issuable: 2 }), VIEWER)).toBe(
      "no-permission",
    );
  });

  it("does not report `no-permission` once some copies are issued", () => {
    expect(
      getCheckInItemLockReason(row({ issuable: 1, issued: 1 }), VIEWER),
    ).toBeNull();
  });

  it("never locks on attendee status — pending attendee with approved items stays issuable", () => {
    // The row carries only item-level counts; attendee approval is not an input.
    expect(getCheckInItemLockReason(row({ issuable: 3 }), ISSUER)).toBeNull();
  });
});

describe("getCheckInItemIssue", () => {
  it("returns approved copies as direct issue targets (no approval needed)", () => {
    expect(getCheckInItemIssue(row({ issuable: 2 }), ISSUER)).toEqual({
      issueIds: ["a0", "a1"],
      approveIds: [],
      approveAndIssue: false,
    });
  });

  it("folds pending copies into the issue set as approve-first targets", () => {
    expect(getCheckInItemIssue(row({ pending: 2 }), APPROVER)).toEqual({
      issueIds: ["p0", "p1"],
      approveIds: ["p0", "p1"],
      approveAndIssue: true,
    });
  });

  it("orders approved copies before pending ones in a mixed row", () => {
    expect(
      getCheckInItemIssue(row({ issuable: 1, pending: 1 }), APPROVER),
    ).toEqual({
      issueIds: ["a0", "p0"],
      approveIds: ["p0"],
      approveAndIssue: true,
    });
  });

  it("excludes pending copies when the operator cannot approve", () => {
    expect(
      getCheckInItemIssue(row({ issuable: 1, pending: 1 }), ISSUER),
    ).toEqual({
      issueIds: ["a0"],
      approveIds: [],
      approveAndIssue: false,
    });
  });

  it("returns null for a pending-only row without approve permission", () => {
    expect(getCheckInItemIssue(row({ pending: 1 }), ISSUER)).toBeNull();
  });

  it("returns null without the issue permission", () => {
    expect(getCheckInItemIssue(row({ issuable: 2 }), VIEWER)).toBeNull();
  });
});
