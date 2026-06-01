import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { collectEventMembershipPermissions } from "./load-event-membership-permissions";

describe("collectEventMembershipPermissions", () => {
  it("unions permissions across multiple event roles", () => {
    const result = collectEventMembershipPermissions({
      roleIds: ["role-a", "role-b"],
      roles: [
        {
          id: "role-a",
          deletedAt: null,
          permissions: ["event.view"],
        },
        {
          id: "role-b",
          deletedAt: null,
          permissions: ["event.update", "event.archive"],
        },
      ],
    });

    expect([...result].sort()).toEqual([
      "event.archive",
      "event.update",
      "event.view",
    ]);
  });

  it("returns an empty set when no event roles are requested", () => {
    expect(
      collectEventMembershipPermissions({ roleIds: [], roles: [] }).size,
    ).toBe(0);
  });

  it("rejects unresolved event roles", () => {
    expect(() =>
      collectEventMembershipPermissions({
        roleIds: ["missing"],
        roles: [],
      }),
    ).toThrowError(ApiError);
  });

  it("rejects deleted event roles", () => {
    expect(() =>
      collectEventMembershipPermissions({
        roleIds: ["deleted"],
        roles: [
          {
            id: "deleted",
            deletedAt: new Date(),
            permissions: ["event.view"],
          },
        ],
      }),
    ).toThrowError("Event membership role is deleted");
  });
});
