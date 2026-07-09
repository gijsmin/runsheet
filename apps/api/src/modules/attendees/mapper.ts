import type {
  AssignedItemStatus,
  AttendeeSource,
  AttendeeStatus,
  AssignedItemIssueSource as GraphQLAssignedItemIssueSource,
} from "@generated/resolvers";
import type {
  ActorType,
  AssignedItem,
  Attendee,
  AttendeeCustomFieldValue,
  AttendeeRemark,
  CheckIn,
  CheckInRosterFilter,
  ListAttendeesFilter,
  RelatedAttendee,
} from "@runsheet/database";
import {
  toGqlAssignedItemStatus,
  toGqlAttendeeSource,
  toGqlAttendeeStatus,
  toGqlIssueSource,
} from "./helpers/graphql-enums";

/**
 * Parent shape passed from attendee resolvers to the `Attendee` field
 * resolvers. Scalars are already in GraphQL form; relations (`event`,
 * `guestlist`, child collections) are hydrated by the field resolvers from the
 * ids carried here. The soft-delete marker is intentionally absent from the
 * exposed fields but retained on the parent so field resolvers can re-check
 * ownership and the `attendee(id)` restore/audit path can surface it.
 */
export type AttendeeParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  guestlistId: string;
  displayNumber: number;
  accessKey: string;
  name: string;
  email: string | null;
  status: AttendeeStatus;
  source: AttendeeSource;
  reviewNote: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps a persisted attendee row into the GraphQL parent shape. */
export const toAttendeeParent = (row: Attendee): AttendeeParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  guestlistId: row.guestlistId,
  displayNumber: row.displayNumber,
  accessKey: row.accessKey,
  name: row.name,
  email: row.email,
  status: toGqlAttendeeStatus(row.status),
  source: toGqlAttendeeSource(row.source),
  reviewNote: row.reviewNote,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

/** Connection parent for `Event.attendees`; carries the scope `groupCounts` re-checks. */
export type AttendeeConnectionParent = {
  workspaceId: string;
  eventId: string;
  filter: ListAttendeesFilter;
  edges: AttendeeEdgeParent[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number;
};

type AttendeeEdgeParent = {
  cursor: string;
  node: AttendeeParent;
};

/**
 * Connection parent for `Event.checkInRoster`. Carries the scope + filter the
 * `facets` field resolver re-checks/recomputes. Edges embed server-derived
 * per-row counts (no full assigned-item rows); `node` is an `AttendeeParent`, so
 * the standard `Attendee` field resolvers hydrate identity/guestlist/dates/
 * activeCheckIn via their loaders.
 */
export type CheckInRosterConnectionParent = {
  workspaceId: string;
  eventId: string;
  filter: CheckInRosterFilter;
  edges: CheckInRosterEdgeParent[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number;
};

type CheckInRosterEdgeParent = {
  cursor: string;
  node: AttendeeParent;
  remarkCount: number;
  itemSummary: { assigned: number; issued: number; issuable: number };
};

export type AttendeeCustomFieldValueParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  customFieldId: string;
  value: AttendeeCustomFieldValue["value"];
};

/** Maps a custom field value row into the attendee field parent shape. */
export const toAttendeeCustomFieldValueParent = (
  row: AttendeeCustomFieldValue,
): AttendeeCustomFieldValueParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  customFieldId: row.customFieldId,
  value: row.value,
});

export type AttendeeRemarkParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  body: string;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps an attendee remark row into the attendee remark GraphQL parent shape. */
export const toAttendeeRemarkParent = (
  row: AttendeeRemark,
): AttendeeRemarkParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  body: row.body,
  createdBy: row.createdBy,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export type RelatedAttendeeParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  relatedAttendeeId: string;
  relationType: string | null;
};

/** Maps a related-attendee row into the GraphQL parent shape. */
export const toRelatedAttendeeParent = (
  row: RelatedAttendee,
): RelatedAttendeeParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  relatedAttendeeId: row.relatedAttendeeId,
  relationType: row.relationType,
});

export type AssignedItemParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  itemId: string;
  eventDateId: string | null;
  status: AssignedItemStatus;
  reviewNote: string | null;
  issuedAt: Date | null;
  issueSource: GraphQLAssignedItemIssueSource | null;
  issuedByActorType: ActorType | null;
  issuedByActorId: string | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps an assigned-item row into the attendee assigned-item parent shape. */
export const toAssignedItemParent = (
  row: AssignedItem,
): AssignedItemParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  itemId: row.itemId,
  eventDateId: row.eventDateId,
  status: toGqlAssignedItemStatus(row.status),
  reviewNote: row.reviewNote,
  issuedAt: row.issuedAt,
  issueSource: row.issueSource ? toGqlIssueSource(row.issueSource) : null,
  issuedByActorType: row.issuedByActorType,
  issuedByActorId: row.issuedByActorId,
  createdBy: row.createdBy,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export type CheckInParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  checkedInAt: Date;
  checkedInByActorType: ActorType | null;
  checkedInByActorId: string | null;
  eventDateId: string | null;
};

/** Maps a check-in row into the CheckIn GraphQL parent shape. */
export const toCheckInParent = (row: CheckIn): CheckInParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  checkedInAt: row.checkedInAt,
  checkedInByActorType: row.checkedInByActorType,
  checkedInByActorId: row.checkedInByActorId,
  eventDateId: row.eventDateId,
});
