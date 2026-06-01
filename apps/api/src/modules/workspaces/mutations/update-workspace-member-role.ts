import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertWorkspaceAccessPermission,
  requireWorkspacePermission,
  resolveMembershipAccess,
} from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import { recordWorkspaceMemberRoleChanged } from "../members/activity";
import { assertNotRemovingLastOwner } from "../members/last-owner";
import { toWorkspaceMemberParent } from "../members/mapper";
import { assertCallerCanManageOwnerTarget } from "../members/owner-target";
import { assertCallerCanAssignWorkspaceRole } from "../roles/assignability";

/** Changes a workspace member's role with Owner-target / last-Owner protection and records `workspace.member_role_changed`. */
export const updateWorkspaceMemberRoleResolver: NonNullable<
  MutationResolvers["updateWorkspaceMemberRole"]
> = async (_parent, { memberId, roleId }, ctx) => {
  requireAuth(ctx);
  const target = await ctx.repos.workspaceMemberships.findByIdActive(memberId);
  assertFound(target, "Workspace member not found");

  await requireWorkspacePermission(
    ctx,
    target.workspaceId,
    "workspace.members.update",
  );

  const nextRole = await ctx.repos.roles.findById(roleId);
  if (!nextRole) {
    throw new ApiError("INVALID_INPUT", "Role not found");
  }
  if (nextRole.scope !== "workspace") {
    throw new ApiError("INVALID_INPUT", "Role must be workspace-scoped");
  }
  if (nextRole.deletedAt) {
    throw new ApiError("INVALID_INPUT", "Role is deleted");
  }
  if (
    nextRole.workspaceId !== null &&
    nextRole.workspaceId !== target.workspaceId
  ) {
    throw new ApiError(
      "INVALID_INPUT",
      "Role belongs to a different workspace",
    );
  }

  const owner = await ctx.repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  assertInvariant(owner, "System Owner role missing");

  const updated = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(
      target.workspaceId,
    );
    const lockedTarget =
      await repos.workspaceMemberships.findByIdActive(memberId);
    assertFound(lockedTarget, "Workspace member not found");
    const lockedAccess = await resolveMembershipAccess(
      repos,
      ctx.user.id,
      lockedTarget.workspaceId,
    );
    assertWorkspaceAccessPermission(lockedAccess, "workspace.members.update");
    if (lockedTarget.userId === lockedAccess.membership.userId) {
      throw new ApiError("FORBIDDEN", "Cannot change your own role");
    }
    const lockedNextRole = await repos.roles.findById(roleId);
    if (!lockedNextRole) {
      throw new ApiError("INVALID_INPUT", "Role not found");
    }
    if (lockedNextRole.scope !== "workspace") {
      throw new ApiError("INVALID_INPUT", "Role must be workspace-scoped");
    }
    if (lockedNextRole.deletedAt) {
      throw new ApiError("INVALID_INPUT", "Role is deleted");
    }
    if (
      lockedNextRole.workspaceId !== null &&
      lockedNextRole.workspaceId !== lockedTarget.workspaceId
    ) {
      throw new ApiError(
        "INVALID_INPUT",
        "Role belongs to a different workspace",
      );
    }

    assertCallerCanManageOwnerTarget({
      callerRoleId: lockedAccess.membership.roleId,
      targetCurrentRoleId: lockedTarget.roleId,
      targetNextRoleId: lockedNextRole.id,
      ownerRoleId: owner.id,
    });
    assertCallerCanAssignWorkspaceRole({
      caller: lockedAccess,
      role: lockedNextRole,
    });

    if (lockedTarget.roleId === lockedNextRole.id) {
      return lockedTarget;
    }

    if (lockedTarget.roleId === owner.id && lockedNextRole.id !== owner.id) {
      await assertNotRemovingLastOwner({
        repos,
        workspaceId: lockedTarget.workspaceId,
        targetMembershipId: lockedTarget.id,
        nextRoleId: lockedNextRole.id,
        action: "change_role",
      });
    }
    const next = await repos.workspaceMemberships.updateRole({
      id: lockedTarget.id,
      roleId: lockedNextRole.id,
    });
    await recordWorkspaceMemberRoleChanged(repos, {
      workspaceId: lockedTarget.workspaceId,
      actorUserId: lockedAccess.membership.userId,
      memberId: lockedTarget.id,
      previousRoleId: lockedTarget.roleId,
      newRoleId: lockedNextRole.id,
    });
    return next;
  });

  return toWorkspaceMemberParent(updated);
};
