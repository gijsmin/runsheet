import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toWorkspaceInvitationParent } from "../invitations/mapper";

/** Lists workspace invitations for the caller's workspace. Requires `workspace.members.view`. Defaults exclude accepted and revoked rows. */
export const workspaceInvitationsResolver: NonNullable<
  QueryResolvers["workspaceInvitations"]
> = async (_parent, { workspaceId, includeAccepted, includeRevoked }, ctx) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.members.view");

  const rows = await ctx.repos.workspaceInvitations.listForWorkspace({
    workspaceId,
    includeAccepted: includeAccepted ?? false,
    includeRevoked: includeRevoked ?? false,
  });

  const now = new Date();
  return rows.map((row) => toWorkspaceInvitationParent(row, now));
};
