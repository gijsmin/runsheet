import type { MutationResolvers } from "@generated/resolvers";
import { createRoleInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { fromGqlRoleScope } from "../helpers/graphql-enums";
import { recordRoleCreated } from "../roles/activity";
import { toGraphQLRole } from "../roles/mapper";
import { assertRoleNameAvailable } from "../roles/names";
import { assertValidPermissionSet } from "../roles/permissions";

/** Creates a custom role in a workspace and records a `role.created` activity row. */
export const createRoleResolver: NonNullable<
  MutationResolvers["createRole"]
> = async (_parent, { workspaceId, input }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.roles.create",
  );
  const parsed = parseInput(createRoleInputSchema, input);
  const dbScope = fromGqlRoleScope(parsed.scope);

  const permissions = assertValidPermissionSet({
    scope: dbScope,
    permissions: parsed.permissionKeys ?? [],
    hasAssignments: false,
  });

  const trimmedName = parsed.name.trim();
  await assertRoleNameAvailable(ctx.repos, {
    workspaceId,
    scope: dbScope,
    name: trimmedName,
  });

  const description = parsed.description?.trim() ?? null;

  try {
    const role = await ctx.db.transaction(async ({ repos }) => {
      const created = await repos.roles.createCustom({
        workspaceId,
        scope: dbScope,
        name: trimmedName,
        description,
        permissions,
      });
      await recordRoleCreated(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        roleName: created.name,
        roleId: created.id,
        scope: dbScope,
        isSystem: created.isSystem,
        initialPermissionCount: permissions.length,
      });
      return created;
    });
    return toGraphQLRole(role, { workspaceContextId: workspaceId });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Role name already exists");
    }
    throw mapPostgresError(err) ?? err;
  }
};
