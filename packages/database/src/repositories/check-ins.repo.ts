import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import type { ActorType } from "../enums";
import { throwRepoInvariant } from "../errors";
import { type CheckIn, checkIns, type NewCheckIn } from "../schema";
import type { DbClient } from "../types";

export type CreateCheckInInput = Pick<
  NewCheckIn,
  "workspaceId" | "eventId" | "attendeeId"
> &
  Partial<
    Pick<
      NewCheckIn,
      | "eventDateId"
      | "checkedInAt"
      | "checkedInByActorType"
      | "checkedInByActorId"
    >
  >;

export type UndoCheckInInput = {
  attendeeId: string;
  /** The date whose check-in to undo (null = the date-less check-in). */
  eventDateId: string | null;
  undoneByActorType?: ActorType | null;
  undoneByActorId?: string | null;
  undoneAt?: Date;
};

export type CheckInsRepository = ReturnType<typeof createCheckInsRepository>;

/**
 * Repository factory for the `check_ins` table (0035). Active state is the row
 * with `undone_at IS NULL`; the partial unique indexes guarantee at most one
 * active row per (attendee, event date) — each date is checked in independently.
 * Undo preserves history (sets `undone_at`, never deletes); the check-in
 * transaction holds an attendee row lock so the active read + insert are
 * serialized per attendee.
 */
export const createCheckInsRepository = (db: DbClient) => ({
  /** Inserts one check-in row. */
  create: (input: CreateCheckInInput): Promise<CheckIn> =>
    db
      .insert(checkIns)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "checkIns",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** The attendee's active (not-undone) check-in for any date, or null. */
  findActiveByAttendeeId: (attendeeId: string): Promise<CheckIn | null> =>
    db
      .select()
      .from(checkIns)
      .where(
        and(eq(checkIns.attendeeId, attendeeId), isNull(checkIns.undoneAt)),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /**
   * The attendee's active (not-undone) check-in for a specific date (null = the
   * date-less check-in), or null. Backs the per-date check-in guard.
   */
  findActiveByAttendeeIdAndDate: (
    attendeeId: string,
    eventDateId: string | null,
  ): Promise<CheckIn | null> =>
    db
      .select()
      .from(checkIns)
      .where(
        and(
          eq(checkIns.attendeeId, attendeeId),
          isNull(checkIns.undoneAt),
          eventDateId === null
            ? isNull(checkIns.eventDateId)
            : eq(checkIns.eventDateId, eventDateId),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /**
   * Undoes the attendee's active check-in for a specific date (null = the
   * date-less check-in): sets `undone_at`/`undone_by_*`. Returns the undone row,
   * or null when there was none (idempotent double-undo). Each date is undone
   * independently — other dates' check-ins are untouched. Never touches issuing.
   */
  undoActiveByAttendeeIdAndDate: (
    args: UndoCheckInInput,
  ): Promise<CheckIn | null> => {
    const now = args.undoneAt ?? new Date();
    return db
      .update(checkIns)
      .set({
        undoneAt: now,
        undoneByActorType: args.undoneByActorType ?? null,
        undoneByActorId: args.undoneByActorId ?? null,
        updatedAt: now,
      })
      .where(
        and(
          eq(checkIns.attendeeId, args.attendeeId),
          isNull(checkIns.undoneAt),
          args.eventDateId === null
            ? isNull(checkIns.eventDateId)
            : eq(checkIns.eventDateId, args.eventDateId),
        ),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /**
   * Batches active check-ins for the given attendees — 0..n per attendee (one per
   * checked-in date), ordered by attendee then most-recent first, with `id` as a
   * deterministic tiebreak so the singular `activeCheckIn` (the first row) is
   * stable when two dates share a `checked_in_at`. Backs both the latest-only
   * `activeCheckIn` field and the all-dates `checkIns` loader.
   */
  listActiveByAttendeeIds: (args: {
    attendeeIds: readonly string[];
  }): Promise<CheckIn[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(checkIns)
      .where(
        and(
          inArray(checkIns.attendeeId, [...args.attendeeIds]),
          isNull(checkIns.undoneAt),
        ),
      )
      .orderBy(
        asc(checkIns.attendeeId),
        desc(checkIns.checkedInAt),
        asc(checkIns.id),
      );
  },
});
