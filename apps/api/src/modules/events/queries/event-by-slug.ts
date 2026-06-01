import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { resolveEventPermissions } from "../helpers/permissions";
import { deriveScheduleState } from "../helpers/schedule-state";
import { toEventParent } from "../mapper";

/** Not-found-safe: returns `null` (indistinguishably) for missing/deactivated/soft-deleted/forbidden so existence never leaks; only `requireAuth` throws. */
export const eventBySlugResolver: NonNullable<
  QueryResolvers["eventBySlug"]
> = async (_parent, { workspaceSlug, eventSlug }, ctx) => {
  requireAuth(ctx);

  const workspace = await ctx.repos.workspaces.findBySlug(workspaceSlug);
  if (!workspace || workspace.deactivatedAt !== null) return null;

  const row = await ctx.repos.events.findNonDeletedByWorkspaceAndSlug({
    workspaceId: workspace.id,
    slug: eventSlug,
  });
  if (!row) return null;

  const permissions = await resolveEventPermissions(ctx, {
    workspaceId: row.workspaceId,
    eventId: row.id,
  });
  if (!permissions.has("event.view")) return null;

  const dates = await ctx.loaders.eventDatesByEventId.load(row.id);
  return toEventParent(
    row,
    deriveScheduleState({
      status: row.status,
      dates,
    }),
  );
};
