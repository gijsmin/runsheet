import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { recordEventArchived } from "../activity";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { deriveScheduleState } from "../helpers/schedule-state";
import { toEventParent } from "../mapper";

/** Archives an active event and records `event.archived` activity in one transaction. */
export const archiveEventResolver: NonNullable<
  MutationResolvers["archiveEvent"]
> = async (_parent, { eventId }, ctx) => {
  const current = await ctx.repos.events.findById(eventId);
  assertEventExists(current);

  const access = await requireEventPermission(ctx, {
    workspaceId: current.workspaceId,
    eventId,
    requiredKey: "event.archive",
  });

  if (current.status !== "active") {
    throw new ApiError("INVALID_INPUT", "Event is not active");
  }

  const next = await ctx.db.transaction(async ({ repos }) => {
    const updated = await repos.events.setStatus({
      id: eventId,
      status: "archived",
      archivedAt: new Date(),
      updatedBy: access.membership.userId,
    });
    await recordEventArchived(repos, {
      workspaceId: current.workspaceId,
      actorUserId: access.membership.userId,
      eventId,
      eventName: updated.name,
    });
    await recomputeOverLimit(repos, current.workspaceId);
    return updated;
  });

  const dates = await ctx.repos.eventDates.listForEvent(eventId);
  return toEventParent(
    next,
    deriveScheduleState({
      status: next.status,
      dates,
    }),
  );
};
