import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toGraphQLRole } from "../roles/mapper";

/** Loads one role visible in a workspace, preserving workspace context for shared system roles. */
export const roleResolver: NonNullable<QueryResolvers["role"]> = async (
  _parent,
  { workspaceId, roleId },
  ctx,
) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.roles.view");

  const role = await ctx.repos.roles.findById(roleId);
  if (!role) return null;
  if (!role.isSystem && role.workspaceId !== workspaceId) return null;

  return toGraphQLRole(role, { workspaceContextId: workspaceId });
};
