import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories } from "@runsheet/database";
import { updateRolePermissionsArgsSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertWorkspaceAccessPermission,
  requireWorkspacePermission,
  resolveMembershipAccess,
} from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import { recordRolePermissionsChanged } from "../roles/activity";
import { toGraphQLRole } from "../roles/mapper";
import { assertValidPermissionSet } from "../roles/permissions";

/** Replaces a custom role's permission set, validates the change against assignment state, and records `role.permissions_changed`. */
export const updateRolePermissionsResolver: NonNullable<
  MutationResolvers["updateRolePermissions"]
> = async (_parent, { roleId, permissionKeys }, ctx) => {
  requireAuth(ctx);
  const role = await ctx.repos.roles.findById(roleId);
  assertFound(role, "Role not found");
  if (role.isSystem) {
    throw new ApiError("FORBIDDEN", "System role cannot be modified", {
      details: { code: "ROLE_IS_SYSTEM" },
      exposeDetails: true,
    });
  }
  if (role.deletedAt) {
    throw new ApiError("INVALID_INPUT", "Role is deleted");
  }
  const workspaceId = role.workspaceId;
  assertInvariant(workspaceId, "Custom role missing workspaceId");

  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.roles.permissions.update",
  );

  const parsed = parseInput(updateRolePermissionsArgsSchema, {
    permissionKeys,
  });

  const next = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
    const lockedRole = await repos.roles.findById(roleId);
    assertFound(lockedRole, "Role not found");
    if (lockedRole.isSystem) {
      throw new ApiError("FORBIDDEN", "System role cannot be modified", {
        details: { code: "ROLE_IS_SYSTEM" },
        exposeDetails: true,
      });
    }
    if (lockedRole.deletedAt) {
      throw new ApiError("INVALID_INPUT", "Role is deleted");
    }
    const lockedWorkspaceId = lockedRole.workspaceId;
    assertInvariant(lockedWorkspaceId, "Custom role missing workspaceId");
    const lockedAccess = await resolveMembershipAccess(
      repos,
      ctx.user.id,
      lockedWorkspaceId,
    );
    assertWorkspaceAccessPermission(
      lockedAccess,
      "workspace.roles.permissions.update",
    );

    const scope = lockedRole.scope;
    const hasAssignments = await roleHasAssignments(repos, {
      workspaceId: lockedWorkspaceId,
      roleId: lockedRole.id,
      scope,
    });
    const permissions = assertValidPermissionSet({
      scope,
      permissions: parsed.permissionKeys,
      hasAssignments,
    });
    const { added, removed } = diff(permissions, lockedRole.permissions);
    if (added.length === 0 && removed.length === 0) {
      return lockedRole;
    }

    const updated = await repos.roles.updatePermissions(roleId, permissions);
    await recordRolePermissionsChanged(repos, {
      workspaceId: lockedWorkspaceId,
      actorUserId: lockedAccess.membership.userId,
      roleName: lockedRole.name,
      roleId,
      scope: lockedRole.scope,
      isSystem: lockedRole.isSystem,
      added,
      removed,
      finalCount: permissions.length,
    });
    return updated;
  });

  return toGraphQLRole(next, { workspaceContextId: workspaceId });
};

const roleHasAssignments = async (
  repos: Repositories,
  args: { workspaceId: string; roleId: string; scope: "workspace" | "event" },
): Promise<boolean> => {
  if (args.scope === "event") {
    const [hasEventMember, hasPendingInvitationGrant] = await Promise.all([
      repos.eventMemberships.existsByRole(args.roleId),
      repos.workspaceInvitations.existsActiveEventGrantByRole({
        workspaceId: args.workspaceId,
        roleId: args.roleId,
      }),
    ]);
    return hasEventMember || hasPendingInvitationGrant;
  }

  const [memberCount, invitationCount] = await Promise.all([
    repos.workspaceMemberships.countActiveByRole({
      workspaceId: args.workspaceId,
      roleId: args.roleId,
    }),
    repos.workspaceInvitations.countActiveByRole({
      workspaceId: args.workspaceId,
      roleId: args.roleId,
    }),
  ]);
  return memberCount + invitationCount > 0;
};

const diff = (
  next: readonly string[],
  prev: readonly string[],
): { added: string[]; removed: string[] } => {
  const nextSet = new Set(next);
  const prevSet = new Set(prev);
  return {
    added: next.filter((k) => !prevSet.has(k)),
    removed: prev.filter((k) => !nextSet.has(k)),
  };
};
