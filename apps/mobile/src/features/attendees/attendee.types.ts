/**
 * Structural contracts between the sync layer and SQLite mappers. The
 * GraphQL sync fragments produce objects that satisfy these shapes
 * (ResultOf<…> assigns structurally); repositories and pure logic depend on
 * these types, not on gql.tada internals.
 */

export type AttendeeStatusValue = "PENDING" | "APPROVED" | "DECLINED";

type SyncCustomFieldValueNode = {
  customField: { id: string };
  value: unknown;
};

export type SyncAssignedItemNode = {
  id: string;
  status: string;
  issuedAt: string | null;
  createdAt: string;
  eventDate: { id: string } | null;
  item: { id: string; name: string; category: string; color: string | null };
};

type SyncCheckInNode = {
  id: string;
  checkedInAt: string;
  eventDate: { id: string } | null;
  checkedInBy: { firstName: string | null; lastName: string | null } | null;
};

export type SyncRemarkNode = {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  createdBy: { firstName: string | null; lastName: string | null } | null;
  createdByTitle: string | null;
};

export type SyncRelatedAttendeeNode = {
  relationType: string | null;
  attendee: { id: string };
};

/** Full attendee payload pulled from the server (initial page or change feed). */
export type SyncAttendeeNode = {
  id: string;
  version: number;
  deletedAt: string | null;
  displayNumber: number;
  displayId: string;
  name: string;
  email: string | null;
  status: AttendeeStatusValue;
  source: string;
  createdAt: string;
  updatedAt: string;
  guestlist: { id: string };
  eventDates: readonly { id: string }[];
  customFieldValues: readonly SyncCustomFieldValueNode[];
  /**
   * Absent — not empty — when the viewer can't read items. The server *throws*
   * on this field without `item.view` or `item.assign`, which would fail the
   * whole roster sync, so it is requested behind `@include`. Undefined means
   * "we didn't ask", and the local rows must be left alone.
   */
  assignedItems?: readonly SyncAssignedItemNode[] | undefined;
  checkIns: readonly SyncCheckInNode[];
  /** Same absent-vs-empty contract as assignedItems, gated `attendee.remarks.view`. */
  remarks?: readonly SyncRemarkNode[] | undefined;
  /** Same contract, gated `attendee.related.view`. */
  relatedAttendees?: readonly SyncRelatedAttendeeNode[] | undefined;
};

export type SyncGuestlistNode = {
  id: string;
  name: string;
  slug: string;
  codePrefix: string;
  color: string | null;
  status: string;
  sortOrder: number;
  customFields: readonly {
    id: string;
    label: string;
    key: string;
    type: string;
    required: boolean;
    options: unknown;
    sortOrder: number;
    status: string;
  }[];
};

export type SyncEventNode = {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  status: string;
  scheduleState: string | null;
  permissions: readonly string[];
  updatedAt: string;
  dates: readonly {
    id: string;
    startsAt: string;
    endsAt: string;
    name: string | null;
    isShowDay: boolean;
  }[];
};

/** Custom field definition as stored in guestlists.customFieldsJson. */
export type StoredCustomField = SyncGuestlistNode["customFields"][number];

/** Row model consumed by the attendee list screen. */
export type AttendeeListRowModel = {
  localId: string;
  name: string;
  displayId: string | null;
  guestlistId: string | null;
  guestlistName: string | null;
  guestlistColor: string | null;
  status: AttendeeStatusValue;
  /** Check-in on the SELECTED event date; null = not checked in on it. */
  checkedInAt: string | null;
  /** That check-in is still waiting to reach the server. */
  checkInPending: boolean;
  /** Attends the selected event date (always true for zero-date events). */
  attendsSelectedDate: boolean;
  syncStatus: "synced" | "pending" | "conflict" | "failed";
  deletedRemotely: boolean;
};
