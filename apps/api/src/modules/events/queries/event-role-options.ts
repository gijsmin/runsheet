import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { listGrantableEventRoles } from "../memberships/grantability";

/** Lists event roles assignable by the caller for a target event. */
export const eventRoleOptionsResolver: NonNullable<
  QueryResolvers["eventRoleOptions"]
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

  const roles = await listGrantableEventRoles(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
  });

  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    description: role.description,
    key: role.key,
    isSystem: role.isSystem,
  }));
};
