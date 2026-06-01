import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toWorkspaceMemberParent } from "../members/mapper";

/** Loads one active workspace member inside the requested workspace boundary. */
export const workspaceMemberResolver: NonNullable<
  QueryResolvers["workspaceMember"]
> = async (_parent, { workspaceId, memberId }, ctx) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.members.view");

  const row = await ctx.repos.workspaceMemberships.findByIdActive(memberId);
  if (!row || row.workspaceId !== workspaceId) return null;
  return toWorkspaceMemberParent(row);
};
