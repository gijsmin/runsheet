import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toWorkspaceMembershipParent } from "../memberships/mapper";

/** Returns the caller's active workspace memberships across every workspace. */
export const myWorkspacesResolver: NonNullable<
  QueryResolvers["myWorkspaces"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  const memberships = await ctx.repos.workspaceMemberships.listActiveByUser({
    userId: ctx.user.id,
  });
  return memberships.map(toWorkspaceMembershipParent);
};
