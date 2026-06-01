import type { AssignedItemStatus, Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

type AttendeeActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

/**
 * Caller-built metadata for `attendee.updated`. Uses the `{ field: { from, to } }`
 * delta shape for bounded fields and `{ changed: true }` markers for free-text
 * fields (`name`, `email`). Never carries raw name/email/note/value contents —
 * the metadata denylist in `core/activity/metadata.ts` is the backstop. Tasks
 * 07/08 build this from the attendee patch before calling `recordAttendeeUpdated`.
 */
export type AttendeeUpdateActivityMetadata = Record<string, unknown>;

export const recordAttendeeCreated = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; guestlistId: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.created",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { guestlist_id: args.guestlistId },
  });

export const recordAttendeeUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    metadata: AttendeeUpdateActivityMetadata;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.updated",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: args.metadata,
  });

export const recordAttendeeApproved = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    fromStatus: string;
    toStatus: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.approved",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { status: { from: args.fromStatus, to: args.toStatus } },
  });

export const recordAttendeeDeclined = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    fromStatus: string;
    toStatus: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.declined",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { status: { from: args.fromStatus, to: args.toStatus } },
  });

export const recordAttendeeMovedGuestlist = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    fromGuestlistId: string;
    toGuestlistId: string;
    fromDisplayId: string;
    toDisplayId: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.moved_guestlist",
    targetType: "attendee",
    targetId: args.attendeeId,
    // Rendered display IDs are non-secret per-event ordinals (CRW-42); they let
    // the entry stay understandable after a guestlist code-prefix changes.
    metadata: {
      from_guestlist_id: args.fromGuestlistId,
      to_guestlist_id: args.toGuestlistId,
      from_display_id: args.fromDisplayId,
      to_display_id: args.toDisplayId,
    },
  });

export const recordAttendeeDeleted = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.deleted",
    targetType: "attendee",
    targetId: args.attendeeId,
  });

export const recordAttendeeRestored = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.restored",
    targetType: "attendee",
    targetId: args.attendeeId,
  });

export const recordAttendeeNoteAdded = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; noteId: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.note_added",
    targetType: "attendee",
    targetId: args.attendeeId,
    // Note body is free-text and is never recorded; only the note id.
    metadata: { note_id: args.noteId },
  });

export const recordAttendeeNoteUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; noteId: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.note_updated",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { note_id: args.noteId },
  });

export const recordRelatedAttendeeAdded = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    relatedAttendeeId: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.related_added",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { related_attendee_id: args.relatedAttendeeId },
  });

export const recordRelatedAttendeeRemoved = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    relatedAttendeeId: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.related_removed",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { related_attendee_id: args.relatedAttendeeId },
  });

export const recordAttendeeCustomFieldValueUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; customFieldId: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "attendee.custom_field_value_updated",
    targetType: "attendee",
    targetId: args.attendeeId,
    // Value contents are never recorded; only which field changed.
    metadata: { custom_field_id: args.customFieldId, changed: true },
  });

export const recordAssignedItemCreated = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    assignedItemId: string;
    itemId: string;
    eventDateId: string | null;
    status: AssignedItemStatus;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "assigned_item.created",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: {
      assigned_item_id: args.assignedItemId,
      item_id: args.itemId,
      event_date_id: args.eventDateId,
      status: args.status,
    },
  });

export const recordAssignedItemRemoved = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    assignedItemId: string;
    itemId: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "assigned_item.removed",
    targetType: "attendee",
    targetId: args.attendeeId,
    metadata: { assigned_item_id: args.assignedItemId, item_id: args.itemId },
  });
