import type { MutationResolvers } from "@generated/resolvers";
import { reorderGuestlistsInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertExactReorderSet, orderedIdsUnchanged } from "@/core/reorder";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordGuestlistsReordered } from "../activity";
import { toGuestlistParent } from "../mapper";

export const reorderGuestlistsResolver: NonNullable<
  MutationResolvers["reorderGuestlists"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(reorderGuestlistsInputSchema, input);
  const event = await ctx.repos.events.findById(eventId);
  // Authorize before the editability check so non-members can't probe archived state.
  assertEventExists(event);
  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "guestlist.reorder",
  });
  assertEventEditable(event);

  const rows = await ctx.db.transaction(async ({ repos }) => {
    await repos.guestlists.lockEventGuestlists(eventId);
    const current =
      await repos.guestlists.listActiveSiblingsForReorder(eventId);
    const currentIds = current.map((row) => row.id);
    assertExactReorderSet(parsed.guestlistIds, currentIds, "guestlistIds");
    if (orderedIdsUnchanged(parsed.guestlistIds, currentIds)) {
      return current;
    }
    const reordered = await repos.guestlists.reorder({
      eventId,
      orderedIds: parsed.guestlistIds,
      updatedBy: access.membership.userId,
    });
    await recordGuestlistsReordered(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      orderedIds: parsed.guestlistIds,
    });
    return reordered;
  });

  return rows.map(toGuestlistParent);
};
