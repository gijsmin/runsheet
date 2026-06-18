import type { MutationResolvers } from "@generated/resolvers";
import { mapUniqueViolation } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import { recordRoleRestored } from "../roles/activity";
import { toGraphQLRole } from "../roles/mapper";
import { assertRoleNameAvailable } from "../roles/names";

/** Restores a deleted custom role, rejecting when an active role with the same name now exists. */
export const restoreRoleResolver: NonNullable<
  MutationResolvers["restoreRole"]
> = async (_parent, { roleId }, ctx) => {
  const role = await ctx.repos.roles.findById(roleId);
  assertFound(role, "Role not found");
  if (role.isSystem) {
    throw new ApiError("FORBIDDEN", "System role cannot be restored", {
      details: { code: "ROLE_IS_SYSTEM" },
      exposeDetails: true,
    });
  }
  if (!role.deletedAt) {
    throw new ApiError("INVALID_INPUT", "Role is not deleted");
  }
  const workspaceId = role.workspaceId;
  assertInvariant(workspaceId, "Custom role missing workspaceId");

  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.roles.restore",
  );

  await assertRoleNameAvailable(ctx.repos, {
    workspaceId,
    scope: role.scope,
    name: role.name,
  });

  // The pre-flight name check is not race-safe: clearing `deletedAt` re-enters
  // the partial unique index, so a concurrent same-name create/restore can race
  // it. Map the unique violation to CONFLICT instead of a raw 500.
  let next: Awaited<ReturnType<typeof ctx.repos.roles.clearDeletedAt>>;
  try {
    next = await ctx.db.transaction(async ({ repos }) => {
      const updated = await repos.roles.clearDeletedAt(roleId);
      await recordRoleRestored(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        roleName: role.name,
        roleId,
        scope: role.scope,
      });
      return updated;
    });
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "Role name already exists",
      }) ?? err
    );
  }

  return toGraphQLRole(next, { workspaceContextId: workspaceId });
};
