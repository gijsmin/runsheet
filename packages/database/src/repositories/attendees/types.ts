import type { AttendeeStatus } from "../../enums";
import type { Attendee, NewAttendee } from "../../schema";

export type CreateAttendeeInput = Pick<
  NewAttendee,
  "workspaceId" | "eventId" | "guestlistId" | "displayNumber" | "name"
> &
  Partial<
    Pick<
      NewAttendee,
      "source" | "email" | "status" | "orderId" | "createdBy" | "updatedBy"
    >
  >;

export type UpdateAttendeeInput = Partial<
  Pick<
    NewAttendee,
    "guestlistId" | "name" | "email" | "status" | "reviewNote" | "updatedBy"
  >
>;

export type ListAttendeesFilter = {
  guestlistId?: string;
  status?: AttendeeStatus;
  search?: string;
  includeDeleted?: boolean;
};

/** Active-attendee count for the workspace's largest non-archived event. */
export type LargestEventAttendeeCount = {
  eventId: string | null;
  eventName: string | null;
  count: number;
};

/**
 * Deterministic keyset cursor for the grouped attendee listing. It encodes the
 * full `(statusOrder, displayNumber, id)` sort tuple so pagination is stable and
 * never skips or duplicates rows across status-group boundaries. The shared
 * `cursor.ts` helpers only carry a single `(field, value, id)` pair and cannot
 * represent this composite key, so the tuple is encoded/decoded locally here.
 */
export type AttendeesConnectionCursor = {
  statusOrder: number;
  displayNumber: number;
  id: string;
};

export type SerializedAttendeesCursor = {
  s?: unknown;
  d?: unknown;
  i?: unknown;
};

export type AttendeesConnectionArgs = {
  eventId: string;
  filter?: ListAttendeesFilter;
  limit: number;
  cursor: AttendeesConnectionCursor | null;
};

export type AttendeesConnectionPage = {
  rows: Attendee[];
  cursors: string[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
};

export type AttendeeStatusCountRow = {
  status: AttendeeStatus;
  count: number;
};
