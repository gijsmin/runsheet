import { describe, expect, it } from "vitest";
import type { DetailItemSource } from "@/modules/attendees/lib/attendee-detail-items";
import {
  buildCheckInItems,
  canIssueRow,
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

  it("counts pending copies without making them issuable", () => {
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
    });
    expect(view.issuableTotal).toBe(0);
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
}) => ({
  issuable: over.issuable ?? 0,
  issued: over.issued ?? 0,
  pending: over.pending ?? 0,
  revoked: over.revoked ?? 0,
});

describe("canIssueRow", () => {
  it("is true only with permission and approved-unissued copies", () => {
    expect(canIssueRow(row({ issuable: 2 }), true)).toBe(true);
  });

  it("is false without the issue permission, even when items are approved", () => {
    expect(canIssueRow(row({ issuable: 2 }), false)).toBe(false);
  });

  it("is false when nothing is issuable", () => {
    expect(canIssueRow(row({ issuable: 0, issued: 1 }), true)).toBe(false);
  });
});

describe("getCheckInItemLockReason", () => {
  it("reports no lock for an issuable row", () => {
    expect(getCheckInItemLockReason(row({ issuable: 2 }), true)).toBeNull();
  });

  it("reports no lock for a fully-issued row (undo is still allowed)", () => {
    expect(getCheckInItemLockReason(row({ issued: 2 }), true)).toBeNull();
  });

  it("locks a pending-only row as `pending`", () => {
    expect(getCheckInItemLockReason(row({ pending: 1 }), true)).toBe("pending");
  });

  it("locks a revoked-only row as `revoked`", () => {
    expect(getCheckInItemLockReason(row({ revoked: 1 }), true)).toBe("revoked");
  });

  it("prefers `pending` over `revoked` when both are present and nothing is actionable", () => {
    expect(
      getCheckInItemLockReason(row({ pending: 1, revoked: 1 }), true),
    ).toBe("pending");
  });

  it("locks an otherwise-issuable row as `no-permission` without the issue permission", () => {
    expect(getCheckInItemLockReason(row({ issuable: 2 }), false)).toBe(
      "no-permission",
    );
  });

  it("does not report `no-permission` once some copies are issued", () => {
    expect(
      getCheckInItemLockReason(row({ issuable: 1, issued: 1 }), false),
    ).toBeNull();
  });

  it("never locks on attendee status — pending attendee with approved items stays issuable", () => {
    // The row carries only item-level counts; attendee approval is not an input.
    expect(getCheckInItemLockReason(row({ issuable: 3 }), true)).toBeNull();
  });
});
