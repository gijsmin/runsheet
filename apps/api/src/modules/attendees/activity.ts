import type {
  AssignedItemStatus,
  IssueSource,
  Repositories,
} from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";
import type { ActivityType } from "@/core/activity/types";
import type { CustomFieldAuditMetadata } from "./helpers/custom-field-audit";

type AttendeeActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

type AttendeeActivityType = Extract<
  ActivityType,
  `attendee.${string}` | `assigned_item.${string}` | `checkin.${string}`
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
 * Caller-built metadata for `attendee.updated`. Uses the per-field delta shape
 * `{ field: { old_display_value, new_display_value } }` for the core attendee
 * fields (`name`, `email`). These values are visible to anyone who can read the
 * attendee, so the activity feed surfaces them to any viewer with
 * `attendee.activity.view` (no redaction). The metadata denylist in
 * `core/activity/metadata.ts` remains the backstop against secret-shaped keys.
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

export const recordAttendeeDatesUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    fromEventDateIds: readonly string[];
    toEventDateIds: readonly string[];
  },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.dates_updated",
    // Event date ids are non-secret per-event references (like guestlist ids),
    // recorded as sorted before/after sets so the change is auditable.
    metadata: {
      event_dates: {
        from: [...args.fromEventDateIds],
        to: [...args.toEventDateIds],
      },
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

export const recordAttendeeRemarkAdded = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; remarkId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.remark_added",
    // Remark body is free-text and is never recorded; only the remark id.
    metadata: { remark_id: args.remarkId },
  });

export const recordAttendeeRemarkUpdated = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; remarkId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "attendee.remark_updated",
    metadata: { remark_id: args.remarkId },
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
  args: AttendeeActivityBase & {
    attendeeId: string;
    audit: CustomFieldAuditMetadata;
  },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    attendeeId: args.attendeeId,
    type: "attendee.custom_field_value_updated",
    // The prebuilt audit object already honors the field's policy: it carries
    // display-safe values only for `field_and_values`. Read access redacts them
    // for viewers without `guestlist.custom_fields.view`.
    metadata: { audit: args.audit },
  });

/**
 * Snapshot fields carried by every assigned-item activity row. `itemName` and
 * `eventDateLabel` are captured at record time (audit history) by
 * `buildAssignedItemActivityLookups`; `groupId` is one id per mutation operation
 * (one assign with quantity N, or one status batch) so the frontend can collapse
 * the per-unit rows back into a single grouped row.
 */
type AssignedItemActivityFields = {
  attendeeId: string;
  assignedItemId: string;
  itemId: string;
  itemName: string;
  eventDateId: string | null;
  eventDateLabel: string | null;
  groupId: string;
};

const assignedItemMetadata = (
  args: AssignedItemActivityFields,
): Record<string, unknown> => ({
  assigned_item_id: args.assignedItemId,
  item_id: args.itemId,
  item_name: args.itemName,
  event_date_id: args.eventDateId,
  event_date_label: args.eventDateLabel,
  group_id: args.groupId,
});

export const recordAssignedItemCreated = (
  repos: Repositories,
  args: AttendeeActivityBase &
    AssignedItemActivityFields & {
      status: AssignedItemStatus;
    },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "assigned_item.created",
    metadata: { ...assignedItemMetadata(args), status: args.status },
  });

export const recordAssignedItemRemoved = (
  repos: Repositories,
  args: AttendeeActivityBase & AssignedItemActivityFields,
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "assigned_item.removed",
    metadata: assignedItemMetadata(args),
  });

type AssignedItemStatusActivityArgs = AttendeeActivityBase &
  AssignedItemActivityFields;

const recordAssignedItemStatusChange = (
  repos: Repositories,
  type: Extract<AttendeeActivityType, `assigned_item.${string}`>,
  args: AssignedItemStatusActivityArgs,
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type,
    metadata: assignedItemMetadata(args),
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

/**
 * Records `assigned_item.issued` (0035). Reuses the assigned-item snapshot plus
 * the `issue_source`; the attendee-detail path always writes `internal`.
 */
export const recordAssignedItemIssued = (
  repos: Repositories,
  args: AttendeeActivityBase &
    AssignedItemActivityFields & { issueSource: IssueSource },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "assigned_item.issued",
    metadata: { ...assignedItemMetadata(args), issue_source: args.issueSource },
  });

/**
 * Records `assigned_item.issue_undone` (0035). Distinct from
 * `assigned_item.restored` (soft-delete restore): this clears issuing state and
 * never touches `deleted_at` or the check-in record.
 */
export const recordAssignedItemIssueUndone = (
  repos: Repositories,
  args: AttendeeActivityBase & AssignedItemActivityFields,
): Promise<void> =>
  recordAttendeeActivity(repos, {
    ...args,
    type: "assigned_item.issue_undone",
    metadata: assignedItemMetadata(args),
  });

/**
 * Records `checkin.performed` (0035). Target is the attendee; metadata carries
 * the check-in id and the selected event date (the date is captured here, not as
 * a separate selection event).
 */
export const recordCheckInPerformed = (
  repos: Repositories,
  args: AttendeeActivityBase & {
    attendeeId: string;
    checkInId: string;
    eventDateId: string | null;
  },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    attendeeId: args.attendeeId,
    type: "checkin.performed",
    metadata: { check_in_id: args.checkInId, event_date_id: args.eventDateId },
  });

/** Records `checkin.undone` (0035); preserves history, never clears issued state. */
export const recordCheckInUndone = (
  repos: Repositories,
  args: AttendeeActivityBase & { attendeeId: string; checkInId: string },
): Promise<void> =>
  recordAttendeeActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorUserId: args.actorUserId,
    attendeeId: args.attendeeId,
    type: "checkin.undone",
    metadata: { check_in_id: args.checkInId },
  });
