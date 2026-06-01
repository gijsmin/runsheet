import type { AssignedItem, AttendeeNote } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { type ResolvedAttendee, requireAttendeeForMutation } from "./access";

/**
 * Sub-record mutation resolution helpers.
 *
 * Note and assigned-item mutations are keyed by the sub-record id, not the
 * attendee id, so they first load the sub-record, derive its `attendeeId`, and
 * THEN run the shared attendee -> event -> workspace ownership chain via
 * `requireAttendeeForMutation`. Workspace/event context is always derived from
 * the resolved attendee's event, never from a client hint, so a cross-workspace
 * caller is rejected by the downstream `requireEventPermission` with `FORBIDDEN`.
 *
 * A missing sub-record is `NOT_FOUND`. The sub-record's denormalized
 * `workspace_id`/`event_id` are re-checked against the resolved attendee so a row
 * that somehow points at a foreign attendee can never leak across tenants.
 */

export type ResolvedAttendeeNote = ResolvedAttendee & { note: AttendeeNote };

/**
 * Loads an attendee note by id, resolves its owning attendee, and asserts the
 * full ownership chain. Soft-deleted notes are treated as missing.
 */
export const requireAttendeeNoteForMutation = async (
  ctx: GraphQLContext,
  noteId: string,
): Promise<ResolvedAttendeeNote> => {
  const note = await ctx.repos.attendeeNotes.findById(noteId);
  if (!note || note.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Attendee note not found");
  }

  const resolved = await requireAttendeeForMutation(ctx, note.attendeeId);
  if (
    note.workspaceId !== resolved.workspaceId ||
    note.eventId !== resolved.event.id
  ) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Attendee note ownership mismatch",
    );
  }
  return { ...resolved, note };
};

export type ResolvedAssignedItem = ResolvedAttendee & {
  assignedItem: AssignedItem;
};

/**
 * Loads an assigned item by id, resolves its owning attendee, and asserts the
 * full ownership chain. Soft-deleted (already-removed) rows are treated as
 * missing so a second remove is a clean `NOT_FOUND`.
 */
export const requireAssignedItemForMutation = async (
  ctx: GraphQLContext,
  assignedItemId: string,
): Promise<ResolvedAssignedItem> => {
  const assignedItem = await ctx.repos.assignedItems.findById(assignedItemId);
  if (!assignedItem || assignedItem.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Assigned item not found");
  }

  const resolved = await requireAttendeeForMutation(
    ctx,
    assignedItem.attendeeId,
  );
  if (
    assignedItem.workspaceId !== resolved.workspaceId ||
    assignedItem.eventId !== resolved.event.id
  ) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Assigned item ownership mismatch",
    );
  }
  return { ...resolved, assignedItem };
};
