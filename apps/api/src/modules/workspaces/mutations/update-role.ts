import type { MutationResolvers } from "@generated/resolvers";
import { updateRoleInputSchema } from "@runsheet/validation";
import { diffFields } from "@/core/activity/changes";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import { recordRoleUpdated } from "../roles/activity";
import { toGraphQLRole } from "../roles/mapper";
import { assertRoleNameAvailable } from "../roles/names";
import { buildRolePatch } from "../roles/patches";

/** Updates a custom role's name/description and records a `role.updated` activity row when any field changed. */
export const updateRoleResolver: NonNullable<
  MutationResolvers["updateRole"]
> = async (_parent, { roleId, input }, ctx) => {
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

  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.roles.update",
  );
  const parsed = parseInput(updateRoleInputSchema, input);
  const patch = buildRolePatch(parsed);

  if (patch.name !== undefined) {
    await assertRoleNameAvailable(ctx.repos, {
      workspaceId,
      scope: role.scope,
      name: patch.name,
      excludeId: role.id,
    });
  }

  const changes = diffFields(role, patch);
  if (Object.keys(changes).length === 0) {
    return toGraphQLRole(role, { workspaceContextId: workspaceId });
  }

  const next = await ctx.db.transaction(async ({ repos }) => {
    const updated = await repos.roles.updateCustom(roleId, patch);
    await recordRoleUpdated(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      roleName: updated.name,
      roleId,
      scope: role.scope,
      isSystem: role.isSystem,
      changes,
    });
    return updated;
  });

  return toGraphQLRole(next, { workspaceContextId: workspaceId });
};
