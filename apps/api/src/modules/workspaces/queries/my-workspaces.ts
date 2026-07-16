import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toWorkspaceMembershipParent } from "../memberships/mapper";

/**
 * Returns the caller's workspace memberships across every workspace — active
 * only unless `includeRemoved` (mobile keeps removed rows visible as
 * "Access removed" beside locally cached data).
 */
export const myWorkspacesResolver: NonNullable<
  QueryResolvers["myWorkspaces"]
> = async (_parent, args, ctx) => {
  requireAuth(ctx);
  const memberships = await ctx.repos.workspaceMemberships.listForUser({
    userId: ctx.user.id,
    includeRemoved: args.includeRemoved ?? false,
  });
  return memberships.map(toWorkspaceMembershipParent);
};
