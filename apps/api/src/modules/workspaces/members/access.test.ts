import type {
  Repositories,
  Role,
  Workspace,
  WorkspaceMembership,
} from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import {
  assertWorkspaceAccessPermission,
  resolveMembershipAccess,
} from "./access";

const expectApiErrorCode = (fn: () => void, code: string) => {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code });
    return;
  }
  throw new Error(`Expected ApiError ${code}`);
};

describe("assertWorkspaceAccessPermission", () => {
  it("throws FORBIDDEN when there is no active workspace membership", () => {
    expectApiErrorCode(
      () => assertWorkspaceAccessPermission(null, "workspace.view"),
      "FORBIDDEN",
    );
    expect(() =>
      assertWorkspaceAccessPermission(null, "workspace.view"),
    ).toThrowError("Not a member of this workspace");
  });

  it("throws FORBIDDEN when the access lacks the required permission", () => {
    expectApiErrorCode(
      () =>
        assertWorkspaceAccessPermission(
          { permissionKeys: new Set(["workspace.view"]) },
          "workspace.members.invite",
        ),
      "FORBIDDEN",
    );
    expect(() =>
      assertWorkspaceAccessPermission(
        { permissionKeys: new Set(["workspace.view"]) },
        "workspace.members.invite",
      ),
    ).toThrowError("Missing permission");
  });

  it("does not throw when the permission is present", () => {
    const access = { permissionKeys: new Set(["workspace.view"]) };

    expect(() =>
      assertWorkspaceAccessPermission(access, "workspace.view"),
    ).not.toThrow();
  });
});

describe("resolveMembershipAccess", () => {
  it("returns membership access for an active workspace", async () => {
    const access = await resolveMembershipAccess(
      createRepos({ workspace: createWorkspace({ deactivatedAt: null }) }),
      "user-1",
      "workspace-1",
    );

    expect(access).toMatchObject({
      membership: { id: "membership-1" },
      role: { id: "role-1" },
    });
    expect(access?.permissionKeys.has("workspace.view")).toBe(true);
  });

  it("throws NOT_FOUND for a deactivated workspace by default", async () => {
    await expect(
      resolveMembershipAccess(
        createRepos({
          workspace: createWorkspace({ deactivatedAt: new Date() }),
        }),
        "user-1",
        "workspace-1",
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("allows deactivated workspaces only when explicitly requested", async () => {
    const access = await resolveMembershipAccess(
      createRepos({
        workspace: createWorkspace({ deactivatedAt: new Date() }),
      }),
      "user-1",
      "workspace-1",
      { allowDeactivated: true },
    );

    expect(access?.membership.id).toBe("membership-1");
  });
});

const createRepos = (args: {
  workspace: Workspace | null;
  membership?: WorkspaceMembership | null;
  role?: Role | null;
}): Repositories =>
  ({
    workspaceMemberships: {
      findActiveByUserAndWorkspace: async () =>
        args.membership ?? createMembership(),
    },
    roles: {
      findById: async () => args.role ?? createRole(),
    },
    workspaces: {
      findById: async () => args.workspace,
    },
  }) as unknown as Repositories;

const createMembership = (): WorkspaceMembership =>
  ({
    id: "membership-1",
    workspaceId: "workspace-1",
    userId: "user-1",
    roleId: "role-1",
    status: "active",
    title: null,
    invitedBy: null,
    joinedAt: new Date("2026-01-01T00:00:00.000Z"),
    removedAt: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  }) satisfies WorkspaceMembership;

const createRole = (): Role =>
  ({
    id: "role-1",
    workspaceId: null,
    scope: "workspace",
    key: "owner",
    name: "Owner",
    description: null,
    permissions: ["workspace.view"],
    isSystem: true,
    deletedAt: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  }) satisfies Role;

const createWorkspace = (
  overrides: Pick<Workspace, "deactivatedAt">,
): Workspace =>
  ({
    id: "workspace-1",
    name: "Workspace",
    slug: "workspace",
    logoFileId: null,
    defaultTimezone: null,
    defaultLocale: null,
    startOfWeek: null,
    deactivatedAt: overrides.deactivatedAt,
    deactivatedBy: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  }) satisfies Workspace;
