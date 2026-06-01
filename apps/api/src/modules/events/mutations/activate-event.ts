import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { recordEventActivated } from "../activity";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { deriveScheduleState } from "../helpers/schedule-state";
import { toEventParent } from "../mapper";

/** Activates a draft event after verifying it has at least one date. */
export const activateEventResolver: NonNullable<
  MutationResolvers["activateEvent"]
> = async (_parent, { eventId }, ctx) => {
  const current = await ctx.repos.events.findById(eventId);
  assertEventExists(current);

  const access = await requireEventPermission(ctx, {
    workspaceId: current.workspaceId,
    eventId,
    requiredKey: "event.update",
  });

  if (current.status !== "draft") {
    throw new ApiError("INVALID_INPUT", "Event is not draft");
  }

  const { updated, dates } = await ctx.db.transaction(async ({ repos }) => {
    await repos.eventDates.lockEventSchedule(eventId);
    const dateCount = await repos.eventDates.countForEvent(eventId);
    if (dateCount < 1) {
      throw new ApiError("INVALID_INPUT", "Event has no dates");
    }
    const row = await repos.events.setStatus({
      id: eventId,
      status: "active",
      archivedAt: null,
      updatedBy: access.membership.userId,
    });
    await recordEventActivated(repos, {
      workspaceId: row.workspaceId,
      actorUserId: access.membership.userId,
      eventId,
      eventName: row.name,
    });
    return {
      updated: row,
      dates: await repos.eventDates.listForEvent(eventId),
    };
  });

  return toEventParent(
    updated,
    deriveScheduleState({
      status: updated.status,
      dates,
    }),
  );
};
