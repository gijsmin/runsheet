import { describe, expect, it } from "vitest";
import { type ActivityType, activityTypeValues } from "./types";

const ITEM_ACTIVITY_TYPES = [
  "item.created",
  "item.updated",
  "item.archived",
  "item.restored",
  "item.reordered",
] as const satisfies readonly ActivityType[];

const EVENT_LIFECYCLE_ACTIVITY_TYPES = [
  "event.created",
  "event.updated",
  "event.activated",
  "event.archived",
  "event.restored",
  "event.deleted",
] as const satisfies readonly ActivityType[];

// 0029 attendee + assigned-item activity types (docs/domains/activity.md).
const ATTENDEE_ACTIVITY_TYPES = [
  "attendee.created",
  "attendee.updated",
  "attendee.approved",
  "attendee.declined",
  "attendee.moved_guestlist",
  "attendee.deleted",
  "attendee.restored",
  "attendee.remark_added",
  "attendee.remark_updated",
  "attendee.related_added",
  "attendee.related_removed",
  "attendee.custom_field_value_updated",
  "assigned_item.created",
  "assigned_item.removed",
] as const satisfies readonly ActivityType[];

// 0030 partner + partner-contact activity types (docs/domains/activity.md).
const PARTNER_ACTIVITY_TYPES = [
  "partner.created",
  "partner.updated",
  "partner.archived",
  "partner.restored",
  "partner_contact.created",
  "partner_contact.updated",
  "partner_contact.archived",
] as const satisfies readonly ActivityType[];

describe("ActivityType", () => {
  it("includes item definition activity types", () => {
    expect(activityTypeValues).toEqual(
      expect.arrayContaining([...ITEM_ACTIVITY_TYPES]),
    );
  });

  it("includes event lifecycle activity types", () => {
    expect(activityTypeValues).toEqual(
      expect.arrayContaining([...EVENT_LIFECYCLE_ACTIVITY_TYPES]),
    );
  });

  it("includes attendee and assigned-item activity types", () => {
    expect(activityTypeValues).toEqual(
      expect.arrayContaining([...ATTENDEE_ACTIVITY_TYPES]),
    );
  });

  it("includes the assigned-item approval lifecycle activity types", () => {
    for (const type of [
      "assigned_item.approved",
      "assigned_item.declined",
      "assigned_item.revoked",
      "assigned_item.restored",
    ] as const) {
      expect(activityTypeValues).toContain(type);
    }
  });

  it("includes the 0035 check-in and item-issuing activity types", () => {
    for (const type of [
      "checkin.performed",
      "checkin.undone",
      "assigned_item.issued",
      "assigned_item.issue_undone",
    ] as const satisfies readonly ActivityType[]) {
      expect(activityTypeValues).toContain(type);
    }
  });

  it("does not include deferred attendee/assigned-item activity types", () => {
    // The order-portal request + briefing flow remains out of scope.
    const deferred = [
      "attendee.submitted",
      "attendee.briefing_opened",
      "attendee.briefing_code_rotated",
      "assigned_item.requested",
    ];
    for (const type of deferred) {
      expect(activityTypeValues).not.toContain(type);
    }
  });

  it("includes partner and partner-contact activity types", () => {
    expect(activityTypeValues).toEqual(
      expect.arrayContaining([...PARTNER_ACTIVITY_TYPES]),
    );
  });

  it("does not include deferred partner activity types", () => {
    for (const type of ["partner.deleted", "partner_contact.removed"]) {
      expect(activityTypeValues).not.toContain(type);
    }
  });
});
