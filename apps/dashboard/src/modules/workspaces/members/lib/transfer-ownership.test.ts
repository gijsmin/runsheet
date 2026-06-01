import { describe, expect, it } from "vitest";
import {
  buildTransferOwnershipPayload,
  isTransferOwnershipVisible,
  selectDefaultDemoteRole,
  selectTransferOwnershipTargets,
  shouldShowWorkspaceSettingsTransferOwnership,
} from "@/modules/workspaces/members/lib/transfer-ownership";

const roles = [
  role("owner", "Owner"),
  role("admin", "Admin"),
  role("viewer", "Viewer"),
] as const;

describe("transfer ownership helpers", () => {
  it("shows transfer ownership only for an owner viewing an active non-owner member", () => {
    expect(
      isTransferOwnershipVisible({
        callerRoleKey: "owner",
        targetRoleKey: "viewer",
        targetStatus: "active",
        isSelf: false,
      }),
    ).toBe(true);

    expect(
      isTransferOwnershipVisible({
        callerRoleKey: "admin",
        targetRoleKey: "viewer",
        targetStatus: "active",
        isSelf: false,
      }),
    ).toBe(false);
    expect(
      isTransferOwnershipVisible({
        callerRoleKey: "owner",
        targetRoleKey: "owner",
        targetStatus: "active",
        isSelf: false,
      }),
    ).toBe(false);
    expect(
      isTransferOwnershipVisible({
        callerRoleKey: "owner",
        targetRoleKey: "viewer",
        targetStatus: "removed",
        isSelf: false,
      }),
    ).toBe(false);
    expect(
      isTransferOwnershipVisible({
        callerRoleKey: "owner",
        targetRoleKey: "viewer",
        targetStatus: "active",
        isSelf: true,
      }),
    ).toBe(false);
  });

  it("shows workspace settings transfer ownership only to Owners", () => {
    expect(shouldShowWorkspaceSettingsTransferOwnership("owner")).toBe(true);
    expect(shouldShowWorkspaceSettingsTransferOwnership("admin")).toBe(false);
    expect(shouldShowWorkspaceSettingsTransferOwnership(null)).toBe(false);
  });

  it("selects active non-owner transfer targets excluding the caller", () => {
    expect(
      selectTransferOwnershipTargets(
        [
          member("caller", "owner", "ACTIVE"),
          member("viewer", "viewer", "ACTIVE"),
          member("admin", "admin", "active"),
          member("other-owner", "owner", "ACTIVE"),
          member("removed", "viewer", "REMOVED"),
        ],
        "caller",
      ).map((target) => target.id),
    ).toEqual(["viewer", "admin"]);
  });

  it("defaults the demotion role to Admin, then the first eligible workspace role", () => {
    expect(selectDefaultDemoteRole(roles)?.id).toBe("admin");
    expect(selectDefaultDemoteRole([roles[0], roles[2]])?.id).toBe("viewer");
    expect(
      selectDefaultDemoteRole([{ ...roles[1], scope: "WORKSPACE" }])?.id,
    ).toBe("admin");
  });

  it("ignores Owner, deleted, and event-scope demotion roles", () => {
    expect(
      selectDefaultDemoteRole([
        roles[0],
        { ...roles[1], isDeleted: true },
        { ...roles[2], scope: "event" },
      ]),
    ).toBeNull();
  });

  it("builds transfer payloads only for eligible demotion roles", () => {
    expect(
      buildTransferOwnershipPayload({
        workspaceId: "workspace-1",
        targetMembershipId: "member-1",
        demoteCallerToRole: roles[1],
      }),
    ).toEqual({
      workspaceId: "workspace-1",
      targetMembershipId: "member-1",
      demoteCallerToRoleId: "admin",
    });

    expect(
      buildTransferOwnershipPayload({
        workspaceId: "workspace-1",
        targetMembershipId: "member-1",
        demoteCallerToRole: roles[0],
      }),
    ).toBeNull();
  });
});

function role(key: string, name: string) {
  return {
    id: key,
    name,
    key,
    scope: "workspace",
    isDeleted: false,
  };
}

function member(id: string, roleKey: string, status: string) {
  return {
    id,
    status,
    user: { id },
    role: { key: roleKey },
  };
}
