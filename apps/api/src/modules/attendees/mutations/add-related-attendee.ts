import type { MutationResolvers } from "@generated/resolvers";
import { addRelatedAttendeeInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordRelatedAttendeeAdded } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { freshAttendeeParent } from "../helpers/fresh-attendee";

/**
 * Links a related attendee to this attendee (`attendee.related.manage`). The
 * related attendee must be a DIFFERENT, non-deleted attendee in the SAME event
 * and workspace (self-link and cross-event/workspace rejected with
 * `INVALID_INPUT`); a duplicate `(attendee_id, related_attendee_id)` pair is
 * rejected (`CONFLICT`) by a pre-check, with the DB unique constraint as the
 * backstop. The relation row and `attendee.related_added` activity commit in one
 * transaction.
 */
export const addRelatedAttendeeResolver: NonNullable<
  MutationResolvers["addRelatedAttendee"]
> = async (_parent, { attendeeId, input }, ctx) => {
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

  const parsed = parseInput(addRelatedAttendeeInputSchema, input);

  if (parsed.relatedAttendeeId === attendee.id) {
    throw new ApiError(
      "INVALID_INPUT",
      "An attendee cannot be related to itself",
      {
        path: ["relatedAttendeeId"],
      },
    );
  }

  const related = await ctx.repos.attendees.findById(parsed.relatedAttendeeId);
  if (
    !related ||
    related.deletedAt !== null ||
    related.eventId !== attendee.eventId ||
    related.workspaceId !== workspaceId
  ) {
    throw new ApiError(
      "INVALID_INPUT",
      "Related attendee is not valid for this event",
      { path: ["relatedAttendeeId"] },
    );
  }

  await ctx.db.transaction(async ({ repos }) => {
    const existing = await repos.relatedAttendees.findByPair({
      attendeeId: attendee.id,
      relatedAttendeeId: related.id,
    });
    if (existing) {
      throw new ApiError("CONFLICT", "These attendees are already related");
    }

    await repos.relatedAttendees.create({
      workspaceId,
      eventId: event.id,
      attendeeId: attendee.id,
      relatedAttendeeId: related.id,
      relationType: parsed.relationType ?? null,
      createdBy: ctx.user.id,
    });
    // Child-table write: move the attendee's offline-sync watermark with it.
    await repos.attendees.touch(attendee.id, { updatedBy: ctx.user.id });
    await recordRelatedAttendeeAdded(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      relatedAttendeeId: related.id,
    });
  });

  return freshAttendeeParent(ctx, attendee.id);
};
