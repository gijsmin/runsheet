import type { EventResolvers } from "@generated/resolvers";

/**
 * Resolves the union of workspace-role + event-membership-role permissions
 * for the calling viewer on this event. Returns `[]` when the viewer is
 * unauthenticated or has no membership in the event's workspace.
 */
export const eventViewerPermissionsResolver: NonNullable<
  EventResolvers["permissions"]
> = async (parent, _args, ctx) => {
  if (!ctx.user) return [];
  const set = await ctx.loaders.eventPermissions.load({
    userId: ctx.user.id,
    eventId: parent.id,
  });
  return [...set];
};
