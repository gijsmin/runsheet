import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type AttendeeRemark,
  attendeeRemarks,
  type NewAttendeeRemark,
} from "../schema";
import type { DbClient } from "../types";

export type CreateAttendeeRemarkInput = Pick<
  NewAttendeeRemark,
  "workspaceId" | "eventId" | "attendeeId" | "body"
> &
  Partial<Pick<NewAttendeeRemark, "createdByUserId" | "updatedByUserId">>;

export type AttendeeRemarksRepository = ReturnType<
  typeof createAttendeeRemarksRepository
>;

/** Repository factory for the `attendee_remarks` table. */
export const createAttendeeRemarksRepository = (db: DbClient) => ({
  /** Inserts one attendee remark row. */
  create: (input: CreateAttendeeRemarkInput): Promise<AttendeeRemark> =>
    db
      .insert(attendeeRemarks)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeRemarks",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds a remark by id without filtering soft-deleted rows. */
  findById: (id: string): Promise<AttendeeRemark | null> =>
    db
      .select()
      .from(attendeeRemarks)
      .where(eq(attendeeRemarks.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists remarks for attendees, excluding soft-deleted rows by default. */
  listByAttendeeIds: (args: {
    attendeeIds: readonly string[];
    includeDeleted?: boolean;
  }): Promise<AttendeeRemark[]> => {
    if (args.attendeeIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(attendeeRemarks.attendeeId, [...args.attendeeIds]),
    ];
    if (!args.includeDeleted) filters.push(isNull(attendeeRemarks.deletedAt));
    return db
      .select()
      .from(attendeeRemarks)
      .where(and(...filters))
      .orderBy(asc(attendeeRemarks.attendeeId), asc(attendeeRemarks.createdAt));
  },

  /** Updates a remark body and optional updater id. */
  update: (args: {
    id: string;
    body: string;
    updatedByUserId?: string | null;
  }): Promise<AttendeeRemark> =>
    db
      .update(attendeeRemarks)
      .set({
        body: args.body,
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(attendeeRemarks.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeRemarks",
            "update",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Soft-deletes a remark by stamping `deletedAt` and optional updater id. */
  softDelete: (args: {
    id: string;
    deletedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<AttendeeRemark> =>
    db
      .update(attendeeRemarks)
      .set({
        deletedAt: args.deletedAt ?? new Date(),
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(attendeeRemarks.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendeeRemarks",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),
});
