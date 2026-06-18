import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import type { IssuedByActorType } from "../enums";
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
  undoneByActorType?: IssuedByActorType | null;
  undoneByActorId?: string | null;
  undoneAt?: Date;
};

export type CheckInsRepository = ReturnType<typeof createCheckInsRepository>;

/**
 * Repository factory for the `check_ins` table (0035). Active state is the row
 * with `undone_at IS NULL`; the partial unique index guarantees at most one
 * active row per attendee. Undo preserves history (sets `undone_at`, never
 * deletes); the check-in transaction holds an attendee row lock so the active
 * read + insert are serialized per attendee.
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

  /** The attendee's active (not-undone) check-in, or null. */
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
   * Undoes the attendee's active check-in (sets `undone_at`/`undone_by_*`).
   * Returns the undone row, or null when there was no active check-in
   * (idempotent double-undo). Never touches issuing state.
   */
  undoActiveByAttendeeId: (args: UndoCheckInInput): Promise<CheckIn | null> => {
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
        ),
      )
      .returning()
      .then(([row]) => row ?? null);
  },

  /**
   * Batches active check-ins for the given attendees (one per attendee by the
   * invariant), most-recent first. Backs the `activeCheckInByAttendeeId`
   * DataLoader.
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
      .orderBy(asc(checkIns.attendeeId), desc(checkIns.checkedInAt));
  },
});
