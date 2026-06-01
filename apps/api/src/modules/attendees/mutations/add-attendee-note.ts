import type { MutationResolvers } from "@generated/resolvers";
import { addAttendeeNoteInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeNoteAdded } from "../activity";
import { requireAttendeeForMutation } from "../helpers/access";
import { toAttendeeParent } from "../mapper";

/**
 * Adds a free-text note to an attendee (`attendee.notes.manage`). The body is
 * trimmed and 1-4000 chars. The note row and its `attendee.note_added` activity
 * commit in one transaction; the body NEVER enters activity metadata (only the
 * note id), per spec 0029 §Activity Log.
 */
export const addAttendeeNoteResolver: NonNullable<
  MutationResolvers["addAttendeeNote"]
> = async (_parent, { attendeeId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId } = await requireAttendeeForMutation(
    ctx,
    attendeeId,
  );

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.notes.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(addAttendeeNoteInputSchema, input);

  await ctx.db.transaction(async ({ repos }) => {
    const note = await repos.attendeeNotes.create({
      workspaceId,
      eventId: event.id,
      attendeeId: attendee.id,
      body: parsed.body,
      createdByUserId: ctx.user.id,
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeNoteAdded(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      noteId: note.id,
    });
  });

  return toAttendeeParent(attendee);
};
