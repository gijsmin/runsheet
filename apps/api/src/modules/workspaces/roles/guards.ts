import type { Repositories, Role, RoleScope } from "@runsheet/database";
import type { ErrorCode } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";

type RoleDeletionRole = {
  isSystem: boolean;
  scope: RoleScope | string;
  workspaceId: string | null;
};

export type RoleDeletionBlocker = {
  code: ErrorCode;
  message: string;
};

export type RoleDeletionDecisionArgs = {
  role: RoleDeletionRole;
  activeWorkspaceMemberCount?: number;
  activeInvitationCount?: number;
  hasEventMember?: boolean;
  hasPendingInvitationEventGrant?: boolean;
};

/** Returns the first reason a role cannot be deleted, or null when deletion is allowed. */
export const getRoleDeletionBlocker = (
  args: RoleDeletionDecisionArgs,
): RoleDeletionBlocker | null => {
  if (args.role.isSystem) {
    return { code: "FORBIDDEN", message: "System roles cannot be deleted" };
  }

  if (args.role.scope === "workspace") {
    if (!args.role.workspaceId) {
      return {
        code: "INTERNAL_SERVER_ERROR",
        message: "Custom workspace role has no workspaceId",
      };
    }
    if ((args.activeWorkspaceMemberCount ?? 0) > 0) {
      return {
        code: "CONFLICT",
        message: "Role is assigned to active members",
      };
    }
    if ((args.activeInvitationCount ?? 0) > 0) {
      return {
        code: "CONFLICT",
        message: "Role is referenced by active invitations",
      };
    }
    return null;
  }

  if (args.role.scope === "event") {
    if (args.hasEventMember || args.hasPendingInvitationEventGrant) {
      return { code: "CONFLICT", message: "Role is assigned to event members" };
    }
    return null;
  }

  return { code: "INTERNAL_SERVER_ERROR", message: "Unknown role scope" };
};

/** Rejects role deletion when the role is a system role or is still referenced. */
export const assertRoleCanBeDeleted = async (
  repos: Repositories,
  role: Role,
): Promise<void> => {
  const staticBlocker = getRoleDeletionBlocker({ role });
  if (staticBlocker) {
    throw new ApiError(staticBlocker.code, staticBlocker.message);
  }

  if (role.scope === "workspace") {
    const workspaceId = role.workspaceId;
    if (!workspaceId) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Custom workspace role has no workspaceId",
      );
    }
    const memberCount = await repos.workspaceMemberships.countActiveByRole({
      workspaceId,
      roleId: role.id,
    });
    const invitationCount = await repos.workspaceInvitations.countActiveByRole({
      workspaceId,
      roleId: role.id,
    });
    const blocker = getRoleDeletionBlocker({
      role,
      activeWorkspaceMemberCount: memberCount,
      activeInvitationCount: invitationCount,
    });
    if (blocker) {
      throw new ApiError(blocker.code, blocker.message);
    }
    return;
  }

  if (role.scope === "event") {
    const hasEventMember = await repos.eventMemberships.existsByRole(role.id);
    const hasPendingInvitationEventGrant = role.workspaceId
      ? await repos.workspaceInvitations.existsActiveEventGrantByRole({
          workspaceId: role.workspaceId,
          roleId: role.id,
        })
      : false;
    const blocker = getRoleDeletionBlocker({
      role,
      hasEventMember,
      hasPendingInvitationEventGrant,
    });
    if (blocker) {
      throw new ApiError(blocker.code, blocker.message);
    }
    return;
  }
};
