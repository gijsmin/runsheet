import { describe, expect, it } from "vitest";
import {
  getGrantableRolesForEvent,
  getRoleChangeOptionsForMembership,
} from "@/modules/workspaces/access/lib/event-access-options";

const roles = [{ id: "manager" }, { id: "viewer" }, { id: "checkin" }];
const memberships = [
  membership("em_1", "event_1", "viewer"),
  membership("em_2", "event_1", "checkin"),
  membership("em_3", "event_2", "viewer"),
];

describe("event access options", () => {
  it("allows a different role on an event that already has access", () => {
    expect(
      getGrantableRolesForEvent(roles, memberships, "event_1").map(
        (role) => role.id,
      ),
    ).toEqual(["manager"]);
  });

  it("keeps the current role selectable while excluding duplicate target roles", () => {
    expect(
      getRoleChangeOptionsForMembership(
        roles,
        memberships,
        memberships[0]!,
      ).map((role) => role.id),
    ).toEqual(["manager", "viewer"]);
  });
});

function membership(id: string, eventId: string, roleId: string) {
  return {
    id,
    event: { id: eventId },
    role: { id: roleId },
  };
}
