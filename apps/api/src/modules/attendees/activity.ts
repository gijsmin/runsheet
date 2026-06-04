import type { AssignedItemStatus, Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";
import type { ActivityType } from "@/core/activity/types";

type AttendeeActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

type AttendeeActivityType = Extract<
  ActivityType,
  `attendee.${string}` | `assigned_item.${string}`
>;

type AttendeeActivityInput = AttendeeActivityBase & {
  attendeeId: string;
  type: AttendeeActivityType;
  metadata?: Record<string, unknown>;
};

const recordAttendeeActivity = (
  repos: Repositories,
  args: AttendeeActivityInput,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: args.type,
    targetType: "attendee",
    targetId: args.attendeeId,
    ...(args.metadata !== undefined ? { metadata: args.metadata } : {}),
  });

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
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.created",
    metadata: { guestlist_id: args.guestlistId },
  });

export const recordAttendeeUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    metadata: AttendeeUpdateActivityMetadata;
  },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.updated",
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
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.approved",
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
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.declined",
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
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.moved_guestlist",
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
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.deleted",
  });

export const recordAttendeeRestored = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.restored",
  });

export const recordAttendeeNoteAdded = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; noteId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.note_added",
    // Note body is free-text and is never recorded; only the note id.
    metadata: { note_id: args.noteId },
  });

export const recordAttendeeNoteUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; noteId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.note_updated",
    metadata: { note_id: args.noteId },
  });

export const recordRelatedAttendeeAdded = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    relatedAttendeeId: string;
  },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.related_added",
    metadata: { related_attendee_id: args.relatedAttendeeId },
  });

export const recordRelatedAttendeeRemoved = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    relatedAttendeeId: string;
  },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.related_removed",
    metadata: { related_attendee_id: args.relatedAttendeeId },
  });

export const recordAttendeeCustomFieldValueUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; customFieldId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.custom_field_value_updated",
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
  recordAttendeeActivity(repos, {
    ...args,
    type: "assigned_item.created",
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
  recordAttendeeActivity(repos, {
    ...args,
    type: "assigned_item.removed",
    metadata: { assigned_item_id: args.assignedItemId, item_id: args.itemId },
  });

type AssignedItemStatusActivityArgs = AttendeeActivityBase & {
  attendeeId: string;
  assignedItemId: string;
  itemId: string;
};

const recordAssignedItemStatusChange = (
  repos: Repositories,
  type: Extract<AttendeeActivityType, `assigned_item.${string}`>,
  args: AssignedItemStatusActivityArgs,
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type,
    metadata: { assigned_item_id: args.assignedItemId, item_id: args.itemId },
  });

/** Records `assigned_item.approved` for a status transition to `approved`. */
export const recordAssignedItemApproved = (
  repos: Repositories,
  args: AssignedItemStatusActivityArgs,
): Promise<void> =>
  recordAssignedItemStatusChange(repos, "assigned_item.approved", args);

/** Records `assigned_item.declined` for a status transition to `declined`. */
export const recordAssignedItemDeclined = (
  repos: Repositories,
  args: AssignedItemStatusActivityArgs,
): Promise<void> =>
  recordAssignedItemStatusChange(repos, "assigned_item.declined", args);

/** Records `assigned_item.revoked` for a status transition to `revoked`. */
export const recordAssignedItemRevoked = (
  repos: Repositories,
  args: AssignedItemStatusActivityArgs,
): Promise<void> =>
  recordAssignedItemStatusChange(repos, "assigned_item.revoked", args);

/** Records `assigned_item.restored` for a status transition back to `pending`. */
export const recordAssignedItemRestored = (
  repos: Repositories,
  args: AssignedItemStatusActivityArgs,
): Promise<void> =>
  recordAssignedItemStatusChange(repos, "assigned_item.restored", args);
