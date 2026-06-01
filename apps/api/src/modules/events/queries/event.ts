import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "../helpers/permissions";
import { deriveScheduleState } from "../helpers/schedule-state";
import { toEventParent } from "../mapper";

/**
 * Returns the event by id when visible to the caller; null when missing or
 * deleted. Throws `FORBIDDEN` when the row exists but the caller lacks
 * `event.view` through workspace or event-membership permissions.
 */
export const eventResolver: NonNullable<QueryResolvers["event"]> = async (
  _parent,
  { id },
  ctx,
) => {
  requireAuth(ctx);

  const row = await ctx.loaders.eventById.load(id);
  if (!row || row.deletedAt !== null) return null;

  await requireEventPermission(ctx, {
    workspaceId: row.workspaceId,
    eventId: row.id,
    requiredKey: "event.view",
  });

  const dates = await ctx.loaders.eventDatesByEventId.load(row.id);
  return toEventParent(
    row,
    deriveScheduleState({
      status: row.status,
      dates,
    }),
  );
};
