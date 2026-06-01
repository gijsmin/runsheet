import { and, asc, eq, inArray } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewRelatedAttendee,
  type RelatedAttendee,
  relatedAttendees,
} from "../schema";
import type { DbClient } from "../types";

export type CreateRelatedAttendeeInput = Pick<
  NewRelatedAttendee,
  "workspaceId" | "eventId" | "attendeeId" | "relatedAttendeeId"
> &
  Partial<Pick<NewRelatedAttendee, "relationType" | "createdByUserId">>;

export type RelatedAttendeesRepository = ReturnType<
  typeof createRelatedAttendeesRepository
>;

/** Repository factory for the `related_attendees` table. */
export const createRelatedAttendeesRepository = (db: DbClient) => ({
  /** Inserts one attendee-to-attendee relation row. */
  create: (input: CreateRelatedAttendeeInput): Promise<RelatedAttendee> =>
    db
      .insert(relatedAttendees)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "relatedAttendees",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds a relation row by id without applying attendee lifecycle filters. */
  findById: (id: string): Promise<RelatedAttendee | null> =>
    db
      .select()
      .from(relatedAttendees)
      .where(eq(relatedAttendees.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds the relation row for a specific attendee pair, if any. */
  findByPair: (args: {
    attendeeId: string;
    relatedAttendeeId: string;
  }): Promise<RelatedAttendee | null> =>
    db
      .select()
      .from(relatedAttendees)
      .where(
        and(
          eq(relatedAttendees.attendeeId, args.attendeeId),
          eq(relatedAttendees.relatedAttendeeId, args.relatedAttendeeId),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists relation rows keyed by primary attendee id for request-scoped batching. */
  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
  }): Promise<RelatedAttendee[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(relatedAttendees)
      .where(inArray(relatedAttendees.attendeeId, [...args.attendeeIds]))
      .orderBy(
        asc(relatedAttendees.attendeeId),
        asc(relatedAttendees.createdAt),
      );
  },

  /** Removes the relation row for a specific (attendee, related attendee) pair. */
  deleteByPair: (args: {
    attendeeId: string;
    relatedAttendeeId: string;
  }): Promise<void> =>
    db
      .delete(relatedAttendees)
      .where(
        and(
          eq(relatedAttendees.attendeeId, args.attendeeId),
          eq(relatedAttendees.relatedAttendeeId, args.relatedAttendeeId),
        ),
      )
      .then(() => undefined),
});
