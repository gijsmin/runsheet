import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordRelatedAttendeeRemoved } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { freshAttendeeParent } from "../helpers/fresh-attendee";

/**
 * Removes a related-attendee link (`attendee.related.manage`). The relation row
 * is HARD-deleted — `related_attendees` has no `deleted_at` (spec 0029 §Data
 * Model Changes). A missing pair is `NOT_FOUND`. The delete and
 * `attendee.related_removed` activity commit in one transaction.
 */
export const removeRelatedAttendeeResolver: NonNullable<
  MutationResolvers["removeRelatedAttendee"]
> = async (_parent, { attendeeId, relatedAttendeeId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.related.manage",
  });
  assertEventEditable(event);

  await ctx.db.transaction(async ({ repos }) => {
    const existing = await repos.relatedAttendees.findByPair({
      attendeeId: attendee.id,
      relatedAttendeeId,
    });
    if (!existing) {
      throw new ApiError("NOT_FOUND", "Related attendee link not found");
    }

    await repos.relatedAttendees.deleteByPair({
      attendeeId: attendee.id,
      relatedAttendeeId,
    });
    // Child-table write: move the attendee's offline-sync watermark with it.
    await repos.attendees.touch(attendee.id, { updatedBy: ctx.user.id });
    await recordRelatedAttendeeRemoved(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      relatedAttendeeId,
    });
  });

  return freshAttendeeParent(ctx, attendee.id);
};
