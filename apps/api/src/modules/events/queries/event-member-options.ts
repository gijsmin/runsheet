import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toAuthUser } from "@/modules/auth/mapper";
import { toUser } from "@/modules/users/mapper";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";

/** Lists active workspace members that can be selected for event membership assignment. */
export const eventMemberOptionsResolver: NonNullable<
  QueryResolvers["eventMemberOptions"]
> = async (_parent, { eventId }, ctx) => {
  requireAuth(ctx);

  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);

  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    requiredKey: "event.members.manage",
  });
  assertEventEditable(event);

  const memberships = await ctx.repos.workspaceMemberships.listForWorkspace({
    workspaceId: event.workspaceId,
    statuses: ["active"],
  });
  const users = await ctx.repos.users.findByIds({
    ids: [...new Set(memberships.map((membership) => membership.userId))],
  });
  const usersById = new Map(users.map((user) => [user.id, user]));

  return memberships.flatMap((membership) => {
    const user = usersById.get(membership.userId);
    if (!user) return [];
    return {
      id: membership.id,
      user: toUser(toAuthUser(user)),
    };
  });
};
