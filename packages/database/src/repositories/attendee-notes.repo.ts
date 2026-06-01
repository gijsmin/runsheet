import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type AttendeeNote,
  attendeeNotes,
  type NewAttendeeNote,
} from "../schema";
import type { DbClient } from "../types";

export type CreateAttendeeNoteInput = Pick<
  NewAttendeeNote,
  "workspaceId" | "eventId" | "attendeeId" | "body"
> &
  Partial<Pick<NewAttendeeNote, "createdByUserId" | "updatedByUserId">>;

export type AttendeeNotesRepository = ReturnType<
  typeof createAttendeeNotesRepository
>;

/** Repository factory for the `attendee_notes` table. */
export const createAttendeeNotesRepository = (db: DbClient) => ({
  create: (input: CreateAttendeeNoteInput): Promise<AttendeeNote> =>
    db
      .insert(attendeeNotes)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeNotes",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  findById: (id: string): Promise<AttendeeNote | null> =>
    db
      .select()
      .from(attendeeNotes)
      .where(eq(attendeeNotes.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
    includeDeleted?: boolean;
  }): Promise<AttendeeNote[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    const filters = [inArray(attendeeNotes.attendeeId, [...args.attendeeIds])];
    if (!args.includeDeleted) filters.push(isNull(attendeeNotes.deletedAt));
    return db
      .select()
      .from(attendeeNotes)
      .where(and(...filters))
      .orderBy(asc(attendeeNotes.attendeeId), asc(attendeeNotes.createdAt));
  },

  update: (args: {
    id: string;
    body: string;
    updatedByUserId?: string | null;
  }): Promise<AttendeeNote> =>
    db
      .update(attendeeNotes)
      .set({
        body: args.body,
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(attendeeNotes.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeNotes",
            "update",
            "update returned no rows",
          );
        }
        return row;
      }),

  softDelete: (args: {
    id: string;
    deletedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<AttendeeNote> =>
    db
      .update(attendeeNotes)
      .set({
        deletedAt: args.deletedAt ?? new Date(),
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(attendeeNotes.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeNotes",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),
});
