import type { ActivityLogEntryResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toAttendeeParent } from "@/modules/attendees/mapper";
import { toAuthUser } from "@/modules/auth/mapper";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";
import { toEventParent } from "@/modules/events/mapper";
import { toUser } from "@/modules/users/mapper";
import { toGraphQLWorkspace } from "@/modules/workspaces/workspace/mapper";

/** Field resolvers for activity-log relation hydration. */
export const activityLogEntryFieldResolvers: ActivityLogEntryResolvers = {
  workspace: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.workspaceById.load(parent.workspaceId),
      "Workspace could not be resolved",
    ).then(toGraphQLWorkspace),
  event: async (parent, _args, ctx) => {
    if (!parent.eventId) return null;
    if (!ctx.user) return null;
    const permissions = await ctx.loaders.eventPermissions.load({
      userId: ctx.user.id,
      eventId: parent.eventId,
    });
    if (!permissions.has("event.view")) return null;

    const row = await ctx.loaders.eventById.load(parent.eventId);
    if (!row) return null;
    const dates = await ctx.loaders.eventDatesByEventId.load(row.id);
    return toEventParent(
      row,
      deriveScheduleState({ status: row.status, dates }),
    );
  },
  targetAttendee: async (parent, _args, ctx) => {
    if (parent.targetType !== "attendee") return null;
    if (!ctx.user) return null;
    const attendee = await ctx.loaders.attendeeById.load(parent.targetId);
    if (!attendee) return null;
    // Workspace isolation: never surface an attendee from another workspace.
    if (attendee.workspaceId !== parent.workspaceId) return null;
    const permissions = await ctx.loaders.eventPermissions.load({
      userId: ctx.user.id,
      eventId: attendee.eventId,
    });
    if (!permissions.has("attendee.view")) return null;
    return toAttendeeParent(attendee);
  },
  actorUser: async (parent, _args, ctx) => {
    if (!parent.actorUserId) return null;
    const row = await ctx.loaders.userById.load(parent.actorUserId);
    return row ? toUser(toAuthUser(row)) : null;
  },
};
