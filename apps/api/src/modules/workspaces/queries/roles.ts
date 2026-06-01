import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { fromGqlRoleScope } from "../helpers/graphql-enums";
import { toGraphQLRole } from "../roles/mapper";

/** Lists system + workspace custom roles visible to the workspace, with optional scope filter and deletion inclusion. */
export const rolesResolver: NonNullable<QueryResolvers["roles"]> = async (
  _parent,
  { workspaceId, scope, includeDeleted },
  ctx,
) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.roles.view");
  const rows = await ctx.repos.roles.listVisibleToWorkspace({
    workspaceId,
    ...(scope ? { scope: fromGqlRoleScope(scope) } : {}),
    includeDeleted: includeDeleted ?? false,
  });
  return rows.map((row) =>
    toGraphQLRole(row, { workspaceContextId: workspaceId }),
  );
};
