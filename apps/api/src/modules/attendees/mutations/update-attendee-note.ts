import type { MutationResolvers } from "@generated/resolvers";
import { updateAttendeeNoteInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordAttendeeNoteUpdated } from "../activity";
import { requireAttendeeNoteForMutation } from "../helpers/references";
import { toAttendeeParent } from "../mapper";

/**
 * Edits an attendee note body (`attendee.notes.manage`). The note is resolved by
 * id first, then its owning attendee runs the shared ownership/permission/editable
 * chain. The body update and `attendee.note_updated` activity commit in one
 * transaction; the body NEVER enters metadata (only the note id).
 */
export const updateAttendeeNoteResolver: NonNullable<
  MutationResolvers["updateAttendeeNote"]
> = async (_parent, { noteId, input }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, note } =
    await requireAttendeeNoteForMutation(ctx, noteId);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.notes.manage",
  });
  assertEventEditable(event);

  const parsed = parseInput(updateAttendeeNoteInputSchema, input);

  await ctx.db.transaction(async ({ repos }) => {
    await repos.attendeeNotes.update({
      id: note.id,
      body: parsed.body,
      updatedByUserId: ctx.user.id,
    });
    await recordAttendeeNoteUpdated(repos, {
      workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      attendeeId: attendee.id,
      noteId: note.id,
    });
  });

  return toAttendeeParent(attendee);
};
