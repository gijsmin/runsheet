import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import {
  assertPlanLimitAllowed,
  canCreateActiveEvent,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import { recordEventRestored } from "../activity";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { deriveScheduleState } from "../helpers/schedule-state";
import { toEventParent } from "../mapper";

/** Restores an archived event to active and records `event.restored` activity. */
export const restoreEventResolver: NonNullable<
  MutationResolvers["restoreEvent"]
> = async (_parent, { eventId }, ctx) => {
  const current = await ctx.repos.events.findById(eventId);
  assertEventExists(current);

  const access = await requireEventPermission(ctx, {
    workspaceId: current.workspaceId,
    eventId,
    requiredKey: "event.restore",
  });

  if (current.status !== "archived") {
    throw new ApiError("INVALID_INPUT", "Event is not archived");
  }

  const next = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(
      current.workspaceId,
    );
    assertPlanLimitAllowed(
      await canCreateActiveEvent(repos, current.workspaceId),
      { workspaceId: current.workspaceId },
    );

    const updated = await repos.events.setStatus({
      id: eventId,
      status: "active",
      archivedAt: null,
      updatedBy: access.membership.userId,
    });
    await recordEventRestored(repos, {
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
