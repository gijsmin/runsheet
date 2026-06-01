import { describe, expect, it } from "vitest";
import {
  collectAccessibleEventActivityScope,
  type EventActivityMembershipPermission,
} from "./workspace-feed-access";

const rows: EventActivityMembershipPermission[] = [
  {
    eventId: "event-a",
    roleId: "role-viewer",
    roleDeletedAt: null,
    rolePermissions: ["event.view", "event.activity.view"],
  },
  {
    eventId: "event-b",
    roleId: "role-checkin",
    roleDeletedAt: null,
    rolePermissions: ["event.view"],
  },
  {
    eventId: "event-c",
    roleId: "role-deleted",
    roleDeletedAt: new Date("2026-05-01T00:00:00.000Z"),
    rolePermissions: ["event.activity.view"],
  },
  {
    eventId: "event-a",
    roleId: "role-manager",
    roleDeletedAt: null,
    rolePermissions: ["event.activity.view"],
  },
];

describe("workspace feed event activity access", () => {
  it("grants every workspace event when the workspace role carries event.activity.view", () => {
    expect(
      collectAccessibleEventActivityScope({
        workspacePermissionKeys: new Set([
          "activity.view",
          "event.activity.view",
        ]),
        eventMembershipPermissions: rows,
      }),
    ).toEqual({
      includeAllWorkspaceEvents: true,
      accessibleEventIds: [],
    });
  });

  it("returns deduped event ids from event memberships with event.activity.view", () => {
    expect(
      collectAccessibleEventActivityScope({
        workspacePermissionKeys: new Set(["activity.view"]),
        eventMembershipPermissions: rows,
      }),
    ).toEqual({
      includeAllWorkspaceEvents: false,
      accessibleEventIds: ["event-a"],
    });
  });

  it("returns no event ids when neither source grants event activity", () => {
    expect(
      collectAccessibleEventActivityScope({
        workspacePermissionKeys: new Set(["activity.view"]),
        eventMembershipPermissions: [
          {
            eventId: "event-b",
            roleId: "role-checkin",
            roleDeletedAt: null,
            rolePermissions: ["event.view"],
          },
        ],
      }),
    ).toEqual({
      includeAllWorkspaceEvents: false,
      accessibleEventIds: [],
    });
  });
});
