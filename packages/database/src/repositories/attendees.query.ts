import { and, eq, isNull, or, sql } from "drizzle-orm";
import { type AttendeeStatus, attendeeStatusValues } from "../enums";
import { type Attendee, attendees } from "../schema";
import type {
  AttendeesConnectionCursor,
  ListAttendeesFilter,
} from "./attendees.types";

// Default grouped listing order (pending -> approved -> declined) used by the
// event connection; tie-broken by display_number then id for stable pagination.
export const statusGroupOrder = sql<number>`case ${attendees.status} when 'pending' then 0 when 'approved' then 1 when 'declined' then 2 else 3 end`;

export const statusOrderValue = (status: AttendeeStatus): number => {
  switch (status) {
    case "pending":
      return 0;
    case "approved":
      return 1;
    case "declined":
      return 2;
  }
};

export const isAttendeeStatus = (value: unknown): value is AttendeeStatus =>
  typeof value === "string" &&
  (attendeeStatusValues as readonly string[]).includes(value);

export const buildListFilters = (args: {
  eventId: string;
  filter?: ListAttendeesFilter | undefined;
  /** Facet counts re-use every base filter except the grouped `status` field. */
  excludeStatus?: boolean;
}) => {
  const filters = [eq(attendees.eventId, args.eventId)];
  if (!args.filter?.includeDeleted) filters.push(isNull(attendees.deletedAt));
  if (args.filter?.guestlistId) {
    filters.push(eq(attendees.guestlistId, args.filter.guestlistId));
  }
  if (!args.excludeStatus && args.filter?.status) {
    filters.push(eq(attendees.status, args.filter.status));
  }
  const search = args.filter?.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    const nameMatch = sql`${attendees.name} ilike ${pattern}`;
    const emailMatch = sql`${attendees.email} ilike ${pattern}`;
    const searchClause = or(nameMatch, emailMatch);
    if (searchClause) filters.push(searchClause);
  }
  return filters;
};

/**
 * Keyset predicate for the grouped order `(statusOrder, displayNumber, id)`:
 * returns rows strictly after the cursor under that lexicographic ordering.
 */
export const buildAfterCursorPredicate = (cursor: AttendeesConnectionCursor) =>
  or(
    sql`${statusGroupOrder} > ${cursor.statusOrder}`,
    and(
      sql`${statusGroupOrder} = ${cursor.statusOrder}`,
      sql`${attendees.displayNumber} > ${cursor.displayNumber}`,
    ),
    and(
      sql`${statusGroupOrder} = ${cursor.statusOrder}`,
      eq(attendees.displayNumber, cursor.displayNumber),
      sql`${attendees.id} > ${cursor.id}`,
    ),
  );

export const toAttendeesCursor = (
  row: Attendee,
): AttendeesConnectionCursor => ({
  statusOrder: statusOrderValue(row.status),
  displayNumber: row.displayNumber,
  id: row.id,
});
