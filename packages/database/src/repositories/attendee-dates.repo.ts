import { asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type AttendeeDate,
  attendeeDates,
  type NewAttendeeDate,
} from "../schema";
import type { DbClient } from "../types";

export type CreateAttendeeDateInput = Pick<
  NewAttendeeDate,
  "workspaceId" | "attendeeId" | "eventDateId"
>;

export type EventDateAttendeeReference = {
  eventDateId: string;
  attendeeId: string;
};

export type AttendeeDatesRepository = ReturnType<
  typeof createAttendeeDatesRepository
>;

/** Repository factory for the `attendee_dates` table. */
export const createAttendeeDatesRepository = (db: DbClient) => ({
  /** Inserts one attendee/event-date link. */
  create: (input: CreateAttendeeDateInput): Promise<AttendeeDate> =>
    db
      .insert(attendeeDates)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeDates",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Deletes all date links for an attendee. */
  removeByAttendee: async (attendeeId: string): Promise<void> => {
    await db
      .delete(attendeeDates)
      .where(eq(attendeeDates.attendeeId, attendeeId));
  },

  /** Replaces all date links for an attendee; callers should run this in their mutation transaction. */
  replaceForAttendee: async (args: {
    workspaceId: string;
    attendeeId: string;
    eventDateIds: readonly string[];
  }): Promise<AttendeeDate[]> => {
    await db
      .delete(attendeeDates)
      .where(eq(attendeeDates.attendeeId, args.attendeeId));
    if (args.eventDateIds.length === 0) return [];
    return db
      .insert(attendeeDates)
      .values(
        args.eventDateIds.map((eventDateId) => ({
          workspaceId: args.workspaceId,
          attendeeId: args.attendeeId,
          eventDateId,
        })),
      )
      .returning();
  },

  /** Inserts attendee/date links, skipping rows that already exist; idempotent for seeding/backfill. */
  createManyIgnoreConflicts: async (
    rows: readonly CreateAttendeeDateInput[],
  ): Promise<void> => {
    if (rows.length === 0) return;
    await db
      .insert(attendeeDates)
      .values(rows.map((row) => ({ ...row })))
      .onConflictDoNothing();
  },

  /** Lists attendee/date links for multiple attendee ids for request-scoped batching and diffing. */
  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
  }): Promise<AttendeeDate[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(attendeeDates)
      .where(inArray(attendeeDates.attendeeId, [...args.attendeeIds]))
      .orderBy(asc(attendeeDates.attendeeId), asc(attendeeDates.eventDateId));
  },

  /** Finds attendee references for event-date removal preflight, regardless of attendee lifecycle state. */
  listReferencesForEventDateIds: (args: {
    eventDateIds: readonly string[];
  }): Promise<EventDateAttendeeReference[]> => {
    if (args.eventDateIds.length === 0) return Promise.resolve([]);
    return db
      .select({
        eventDateId: attendeeDates.eventDateId,
        attendeeId: attendeeDates.attendeeId,
      })
      .from(attendeeDates)
      .where(inArray(attendeeDates.eventDateId, [...args.eventDateIds]))
      .orderBy(asc(attendeeDates.eventDateId), asc(attendeeDates.attendeeId));
  },
});
