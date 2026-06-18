import { describe, expect, it } from "vitest";
import { getAttendeePermissions } from "./permissions";

/**
 * Affordance derivation for the attendee surface. These gate UI convenience only
 * (backend stays authoritative, spec 0029 §Permissions); the test pins the exact
 * key->affordance contract and the combined Activity-tab gate.
 */
describe("getAttendeePermissions", () => {
  it("grants nothing for an empty key set", () => {
    const perms = getAttendeePermissions([]);
    expect(Object.values(perms).every((value) => value === false)).toBe(true);
  });

  it("maps each affordance to its backend permission key", () => {
    expect(getAttendeePermissions(["attendee.view"]).canView).toBe(true);
    expect(getAttendeePermissions(["attendee.create"]).canCreate).toBe(true);
    expect(getAttendeePermissions(["attendee.update"]).canUpdate).toBe(true);
    expect(getAttendeePermissions(["attendee.delete"]).canDelete).toBe(true);
    expect(getAttendeePermissions(["attendee.restore"]).canRestore).toBe(true);
    expect(getAttendeePermissions(["attendee.approve"]).canApprove).toBe(true);
    expect(getAttendeePermissions(["attendee.decline"]).canDecline).toBe(true);
    expect(
      getAttendeePermissions(["attendee.change_guestlist"]).canChangeGuestlist,
    ).toBe(true);
    expect(
      getAttendeePermissions(["attendee.remarks.view"]).canViewAttendeeRemarks,
    ).toBe(true);
    expect(
      getAttendeePermissions(["attendee.remarks.manage"])
        .canManageAttendeeRemarks,
    ).toBe(true);
    expect(
      getAttendeePermissions(["attendee.related.view"]).canViewRelated,
    ).toBe(true);
    expect(
      getAttendeePermissions(["attendee.related.manage"]).canManageRelated,
    ).toBe(true);
    expect(getAttendeePermissions(["item.view"]).canViewAssignedItems).toBe(
      true,
    );
    expect(getAttendeePermissions(["item.assign"]).canViewAssignedItems).toBe(
      true,
    );
    expect(getAttendeePermissions(["item.assign"]).canAssignItems).toBe(true);
    expect(getAttendeePermissions(["item.issue"]).canIssueItems).toBe(true);
    expect(getAttendeePermissions(["checkin.view"]).canViewCheckIn).toBe(true);
  });

  it("requires attendee.view plus both activity keys for the Activity tab", () => {
    expect(
      getAttendeePermissions(["event.activity.view"]).canViewActivity,
    ).toBe(false);
    expect(
      getAttendeePermissions(["attendee.activity.view"]).canViewActivity,
    ).toBe(false);
    expect(
      getAttendeePermissions(["event.activity.view", "attendee.activity.view"])
        .canViewActivity,
    ).toBe(false);
    expect(
      getAttendeePermissions([
        "attendee.view",
        "event.activity.view",
        "attendee.activity.view",
      ]).canViewActivity,
    ).toBe(true);
  });

  it("does not grant unrelated affordances from a single key", () => {
    const perms = getAttendeePermissions(["attendee.view"]);
    expect(perms.canCreate).toBe(false);
    expect(perms.canDelete).toBe(false);
    expect(perms.canViewAssignedItems).toBe(false);
    expect(perms.canAssignItems).toBe(false);
    expect(perms.canManageAttendeeRemarks).toBe(false);
  });
});
