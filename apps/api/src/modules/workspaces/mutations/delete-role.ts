import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import { recordRoleDeleted } from "../roles/activity";
import { assertRoleCanBeDeleted } from "../roles/guards";
import { toGraphQLRole } from "../roles/mapper";

/** Deletes a custom role after `assertRoleCanBeDeleted` verifies no active references remain. */
export const deleteRoleResolver: NonNullable<
  MutationResolvers["deleteRole"]
> = async (_parent, { roleId }, ctx) => {
  const role = await ctx.repos.roles.findById(roleId);
  assertFound(role, "Role not found");
  if (role.isSystem) {
    throw new ApiError("FORBIDDEN", "System role cannot be deleted", {
      details: { code: "ROLE_IS_SYSTEM" },
      exposeDetails: true,
    });
  }
  if (role.deletedAt) {
    throw new ApiError("INVALID_INPUT", "Role already deleted");
  }
  const workspaceId = role.workspaceId;
  assertInvariant(workspaceId, "Custom role missing workspaceId");

  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.roles.delete",
  );

  const next = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);
    // Raises CONFLICT for active references (memberships, invitations, event memberships).
    await assertRoleCanBeDeleted(repos, role);

    const updated = await repos.roles.setDeletedAt(roleId, new Date());
    await recordRoleDeleted(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      roleName: role.name,
      roleId,
      scope: role.scope,
    });
    return updated;
  });

  return toGraphQLRole(next, { workspaceContextId: workspaceId });
};
