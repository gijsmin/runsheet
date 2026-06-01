import type { MutationResolvers } from "@generated/resolvers";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { recordEventDeleted } from "../activity";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { toEventParent } from "../mapper";

/** Deletes an event and records `event.deleted` activity with its prior status. */
export const deleteEventResolver: NonNullable<
  MutationResolvers["deleteEvent"]
> = async (_parent, { eventId }, ctx) => {
  const current = await ctx.repos.events.findById(eventId);
  assertEventExists(current);

  const access = await requireEventPermission(ctx, {
    workspaceId: current.workspaceId,
    eventId,
    requiredKey: "event.delete",
  });

  const next = await ctx.db.transaction(async ({ repos }) => {
    const updated = await repos.events.setDeletedAt({
      id: eventId,
      deletedAt: new Date(),
      updatedBy: access.membership.userId,
    });
    await recordEventDeleted(repos, {
      workspaceId: current.workspaceId,
      actorUserId: access.membership.userId,
      eventId,
      eventName: updated.name,
      priorStatus: current.status,
    });
    await recomputeOverLimit(repos, current.workspaceId);
    return updated;
  });

  return toEventParent(next, null);
};
