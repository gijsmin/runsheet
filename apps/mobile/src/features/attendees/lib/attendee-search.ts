import type { SQL } from "drizzle-orm";
import { and, eq, inArray, like, or, sql } from "drizzle-orm";
import { attendees, checkIns } from "@/db/schema";
import type { AttendeeStatusValue } from "../attendee.types";

export type AttendeeListFilter = {
  workspaceId: string;
  eventId: string;
  /**
   * Event date the check-in column and check-in filters are scoped to.
   * `null` (zero-date event) matches the `''` sentinel check-in rows.
   */
  selectedDateId: string | null;
  guestlistIds?: readonly string[];
  status?: AttendeeStatusValue;
  /** Checked in on the selected date (true) or still to go (false). */
  checkedIn?: boolean;
  search?: string;
  /** Local changes the server rejected, or that need a decision. */
  needsAttentionOnly?: boolean;
};

/** Escapes LIKE wildcards so user input matches literally. */
export const escapeLikePattern = (term: string): string =>
  term.replace(/([\\%_])/g, "\\$1");

const checkedInOnDate = (dateId: string): SQL =>
  sql`EXISTS (SELECT 1 FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id} AND ${checkIns.eventDateId} = ${dateId})`;

/** Attends the selected date (every attendee attends the zero-date sentinel). */
export const attendsDateCondition = (dateId: string): SQL =>
  dateId === ""
    ? sql`1 = 1`
    : sql`EXISTS (SELECT 1 FROM json_each(${attendees.eventDateIdsJson}) WHERE json_each.value = ${dateId})`;

/**
 * WHERE builder for the attendee list. Workspace and event scoping are
 * unconditional — every query is partitioned, never global.
 */
export const buildAttendeeListWhere = (filter: AttendeeListFilter): SQL => {
  const dateId = filter.selectedDateId ?? "";
  const conditions: SQL[] = [
    eq(attendees.workspaceId, filter.workspaceId),
    eq(attendees.eventId, filter.eventId),
  ];

  // An attendee removed on the server is hidden from the roster, but the local
  // change made against it still needs resolving — the needs-attention filter
  // is the only route back to it.
  const needsAttention = or(
    inArray(attendees.syncStatus, ["failed", "conflict"]),
    eq(attendees.deletedRemotely, 1),
  );
  if (filter.needsAttentionOnly && needsAttention) {
    conditions.push(needsAttention);
  } else {
    conditions.push(eq(attendees.deletedRemotely, 0));
  }

  if (filter.guestlistIds && filter.guestlistIds.length > 0) {
    conditions.push(inArray(attendees.guestlistId, [...filter.guestlistIds]));
  }
  if (filter.status) {
    conditions.push(eq(attendees.status, filter.status));
  }
  if (filter.search) {
    const pattern = `%${escapeLikePattern(filter.search.toLowerCase().trim())}%`;
    conditions.push(sql`${like(attendees.searchText, pattern)} ESCAPE '\\'`);
  }
  if (filter.checkedIn === true) {
    conditions.push(checkedInOnDate(dateId));
  } else if (filter.checkedIn === false) {
    // "Not checked in" = attends the selected date and has no check-in on it.
    conditions.push(attendsDateCondition(dateId));
    conditions.push(sql`NOT ${checkedInOnDate(dateId)}`);
  }

  const combined = and(...conditions);
  if (!combined) throw new Error("attendee list filter produced no conditions");
  return combined;
};
