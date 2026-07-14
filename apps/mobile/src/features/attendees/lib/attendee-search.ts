import type { SQL } from "drizzle-orm";
import { and, eq, like, ne, sql } from "drizzle-orm";
import { attendees, checkIns } from "@/db/schema";
import type { AttendeeStatusValue } from "../attendee.types";

export type AttendeeListFilter = {
  workspaceId: string;
  eventId: string;
  guestlistId?: string;
  status?: AttendeeStatusValue;
  checkedIn?: boolean;
  search?: string;
  /** Only rows with unsynced local work (pending / failed / conflict). */
  pendingSyncOnly?: boolean;
};

/** Escapes LIKE wildcards so user input matches literally. */
export const escapeLikePattern = (term: string): string =>
  term.replace(/([\\%_])/g, "\\$1");

/**
 * WHERE builder for the attendee list. Workspace and event scoping are
 * unconditional — every query is partitioned, never global.
 */
export const buildAttendeeListWhere = (filter: AttendeeListFilter): SQL => {
  const conditions: SQL[] = [
    eq(attendees.workspaceId, filter.workspaceId),
    eq(attendees.eventId, filter.eventId),
    eq(attendees.deletedRemotely, 0),
  ];

  if (filter.guestlistId) {
    conditions.push(eq(attendees.guestlistId, filter.guestlistId));
  }
  if (filter.status) {
    conditions.push(eq(attendees.status, filter.status));
  }
  if (filter.search) {
    const pattern = `%${escapeLikePattern(filter.search.toLowerCase().trim())}%`;
    conditions.push(sql`${like(attendees.searchText, pattern)} ESCAPE '\\'`);
  }
  if (filter.checkedIn !== undefined) {
    const existsActive = sql`EXISTS (SELECT 1 FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id})`;
    conditions.push(filter.checkedIn ? existsActive : sql`NOT ${existsActive}`);
  }
  if (filter.pendingSyncOnly) {
    conditions.push(ne(attendees.syncStatus, "synced"));
  }

  const combined = and(...conditions);
  if (!combined) throw new Error("attendee list filter produced no conditions");
  return combined;
};
