import type { Role } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import type { MembershipAccess } from "../members/access";
import { assertCallerCanAssignWorkspaceRole } from "./assignability";

describe("assertCallerCanAssignWorkspaceRole", () => {
  it("allows Owner to assign privileged workspace roles", () => {
    expect(() =>
      assertCallerCanAssignWorkspaceRole({
        caller: makeAccess(ownerRole),
        role: makeRole({
          permissions: ["workspace.view", "workspace.roles.create"],
        }),
      }),
    ).not.toThrow();
  });

  it("rejects non-Owner assignment of role-management permissions", () => {
    expectForbidden(() =>
      assertCallerCanAssignWorkspaceRole({
        caller: makeAccess(adminRole),
        role: makeRole({
          permissions: ["workspace.view", "workspace.roles.create"],
        }),
      }),
    );
  });

  it("rejects non-Owner assignment of permissions the caller does not hold", () => {
    expectForbidden(() =>
      assertCallerCanAssignWorkspaceRole({
        caller: makeAccess(inviterRole),
        role: makeRole({
          permissions: ["workspace.view", "event.create"],
        }),
      }),
    );
  });
});

function expectForbidden(fn: () => void): void {
  try {
    fn();
  } catch (err) {
    expect(err).toMatchObject({ code: "FORBIDDEN" });
    return;
  }
  throw new Error("expected FORBIDDEN error");
}

const ownerRole = makeRole({
  id: "owner-role",
  key: "owner",
  isSystem: true,
  permissions: [
    "workspace.view",
    "workspace.roles.create",
    "workspace.deactivate",
  ],
});

const adminRole = makeRole({
  id: "admin-role",
  key: "admin",
  isSystem: true,
  permissions: ["workspace.view", "workspace.members.update", "event.create"],
});

const inviterRole = makeRole({
  id: "inviter-role",
  permissions: [
    "workspace.view",
    "workspace.members.view",
    "workspace.members.invite",
  ],
});

function makeAccess(role: Role): MembershipAccess {
  return {
    role,
    permissionKeys: new Set(role.permissions),
    membership: {
      id: "membership-1",
      workspaceId: "workspace-1",
      userId: "user-1",
      roleId: role.id,
      status: "active",
      title: null,
      invitedBy: null,
      joinedAt: new Date("2026-05-01T00:00:00.000Z"),
      removedAt: null,
      createdAt: new Date("2026-05-01T00:00:00.000Z"),
      updatedAt: new Date("2026-05-01T00:00:00.000Z"),
    },
  };
}

function makeRole(overrides: Partial<Role> = {}): Role {
  return {
    id: "role-1",
    workspaceId: "workspace-1",
    scope: "workspace",
    key: null,
    name: "Role",
    description: "",
    permissions: ["workspace.view"],
    isSystem: false,
    deletedAt: null,
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
    ...overrides,
  };
}
