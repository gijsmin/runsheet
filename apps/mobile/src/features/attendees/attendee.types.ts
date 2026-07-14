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

type SyncAssignedItemNode = {
  id: string;
  status: string;
  issuedAt: string | null;
  eventDate: { id: string } | null;
  item: { id: string; name: string; category: string };
};

type SyncCheckInNode = {
  id: string;
  checkedInAt: string;
  eventDate: { id: string } | null;
  checkedInBy: { firstName: string | null; lastName: string | null } | null;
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
  assignedItems: readonly SyncAssignedItemNode[];
  checkIns: readonly SyncCheckInNode[];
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
  checkedIn: boolean;
  syncStatus: "synced" | "pending" | "conflict" | "failed";
  deletedRemotely: boolean;
};
