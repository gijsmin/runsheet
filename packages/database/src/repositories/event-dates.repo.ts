import { and, asc, count, eq, gt, inArray, lt, ne, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EventDate,
  eventDates,
  type NewEventDate,
} from "../schema/event-dates";
import type { DbClient } from "../types";

export type CreateEventDateInput = Pick<
  NewEventDate,
  "workspaceId" | "eventId" | "startsAt" | "endsAt"
> &
  Partial<Pick<NewEventDate, "name" | "isShowDay" | "createdBy" | "updatedBy">>;

export type UpdateEventDateInput = Partial<
  Pick<NewEventDate, "startsAt" | "endsAt" | "name" | "isShowDay" | "updatedBy">
>;

export type EventDatesRepository = ReturnType<
  typeof createEventDatesRepository
>;

export type EventDateWindow = {
  id?: string;
  startsAt: Date;
  endsAt: Date;
};

/** Returns true when two half-open `[startsAt, endsAt)` event date windows overlap. */
export const eventDateWindowsOverlap = (
  left: EventDateWindow,
  right: EventDateWindow,
): boolean => left.startsAt < right.endsAt && right.startsAt < left.endsAt;

/** Finds the first overlapping event date window, optionally excluding the current row. */
export const findOverlappingEventDateWindow = (args: {
  windows: readonly EventDateWindow[];
  candidate: EventDateWindow;
  excludeId?: string;
}): EventDateWindow | null =>
  args.windows.find((window) => {
    if (args.excludeId && window.id === args.excludeId) return false;
    return eventDateWindowsOverlap(window, args.candidate);
  }) ?? null;

/** Repository factory for the `event_dates` table. */
export const createEventDatesRepository = (db: DbClient) => ({
  /** Inserts an event date row; the caller is responsible for validating `endsAt > startsAt`. */
  create: (input: CreateEventDateInput): Promise<EventDate> =>
    db
      .insert(eventDates)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "eventDates",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Updates an event date's mutable fields; only fields the caller provides are written. */
  update: (id: string, input: UpdateEventDateInput): Promise<EventDate> => {
    const patch: Partial<NewEventDate> = { updatedAt: new Date() };
    if (input.startsAt !== undefined) patch.startsAt = input.startsAt;
    if (input.endsAt !== undefined) patch.endsAt = input.endsAt;
    if (input.name !== undefined) patch.name = input.name;
    if (input.isShowDay !== undefined) patch.isShowDay = input.isShowDay;
    if (input.updatedBy !== undefined) patch.updatedBy = input.updatedBy;
    return db
      .update(eventDates)
      .set(patch)
      .where(eq(eventDates.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "eventDates",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Hard-deletes a single event date row by id. */
  remove: async (id: string): Promise<void> => {
    await db.delete(eventDates).where(eq(eventDates.id, id));
  },

  /** Serializes schedule invariant checks and writes for one event inside the current transaction. */
  lockEventSchedule: async (eventId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 0::bigint))`,
    );
  },

  /** Finds an event date by id; returns null when missing. */
  findById: (id: string): Promise<EventDate | null> =>
    db
      .select()
      .from(eventDates)
      .where(eq(eventDates.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds event dates by ids without filtering lifecycle state. */
  findByIds: (args: { ids: readonly string[] }): Promise<EventDate[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(eventDates)
      .where(inArray(eventDates.id, [...args.ids]));
  },

  /** Lists event dates for an event sorted by `(starts_at, name)`. */
  listForEvent: (eventId: string): Promise<EventDate[]> =>
    db
      .select()
      .from(eventDates)
      .where(eq(eventDates.eventId, eventId))
      .orderBy(asc(eventDates.startsAt), asc(eventDates.name)),

  /** Lists event dates for multiple events, sorted by `(starts_at, name, id)` for deterministic ordering. */
  listForEvents: (args: {
    eventIds: readonly string[];
  }): Promise<EventDate[]> => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(eventDates)
      .where(inArray(eventDates.eventId, [...args.eventIds]))
      .orderBy(
        asc(eventDates.startsAt),
        asc(eventDates.name),
        asc(eventDates.id),
      );
  },

  /** Checks whether a half-open `[startsAt, endsAt)` range overlaps another date for the same event; touching boundaries do not overlap. */
  existsOverlap: (args: {
    eventId: string;
    startsAt: Date;
    endsAt: Date;
    excludeId?: string;
  }): Promise<boolean> => {
    // Half-open [starts_at, ends_at): a overlaps b iff
    //   a.starts_at <  b.ends_at  AND  b.starts_at <  a.ends_at
    // Touching boundaries (a.starts_at == b.ends_at) → no overlap.
    const filters = [
      eq(eventDates.eventId, args.eventId),
      lt(eventDates.startsAt, args.endsAt),
      gt(eventDates.endsAt, args.startsAt),
    ];
    if (args.excludeId) filters.push(ne(eventDates.id, args.excludeId));
    return db
      .select({ id: eventDates.id })
      .from(eventDates)
      .where(and(...filters))
      .limit(1)
      .then((rows) => rows.length > 0);
  },

  /** Returns the total number of event dates attached to an event. */
  countForEvent: (eventId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(eventDates)
      .where(eq(eventDates.eventId, eventId))
      .then(([row]) => Number(row?.value ?? 0)),
});
