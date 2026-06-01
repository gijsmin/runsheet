import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { requireAttendeeNoteForMutation } from "../helpers/references";
import { toAttendeeParent } from "../mapper";

/**
 * Soft-deletes an attendee note (`attendee.notes.manage`; sets `deleted_at`, the
 * row is preserved). The note is resolved by id first, then its owning attendee
 * runs the shared ownership/permission/editable chain.
 *
 * No activity is recorded: spec 0029 §Activity Log defines only
 * `attendee.note_added` / `attendee.note_updated` — there is NO
 * note-deleted/removed activity type, so this mutation intentionally records
 * none.
 */
export const deleteAttendeeNoteResolver: NonNullable<
  MutationResolvers["deleteAttendeeNote"]
> = async (_parent, { noteId }, ctx) => {
  requireAuth(ctx);
  const { attendee, event, workspaceId, note } =
    await requireAttendeeNoteForMutation(ctx, noteId);

  await requireEventPermission(ctx, {
    workspaceId,
    eventId: event.id,
    requiredKey: "attendee.notes.manage",
  });
  assertEventEditable(event);

  await ctx.repos.attendeeNotes.softDelete({
    id: note.id,
    updatedByUserId: ctx.user.id,
  });

  return toAttendeeParent(attendee);
};
