import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type Attendee, attendees, type NewAttendee } from "../../schema";
import type { DbClient } from "../../types";
import type { CreateAttendeeInput, UpdateAttendeeInput } from "./types";

/** Repository fragment for attendee creation and lifecycle writes. */
export const createAttendeesWriteRepository = (db: DbClient) => ({
  create: (input: CreateAttendeeInput): Promise<Attendee> =>
    db
      .insert(attendees)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  update: (id: string, input: UpdateAttendeeInput): Promise<Attendee> => {
    const patch: Partial<NewAttendee> = { updatedAt: new Date() };
    if (input.guestlistId !== undefined) patch.guestlistId = input.guestlistId;
    if (input.name !== undefined) patch.name = input.name;
    if (input.email !== undefined) patch.email = input.email;
    if (input.status !== undefined) patch.status = input.status;
    if (input.updatedBy !== undefined) {
      patch.updatedBy = input.updatedBy;
    }
    return db
      .update(attendees)
      .set(patch)
      .where(eq(attendees.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  softDelete: (args: {
    id: string;
    deletedAt?: Date;
    updatedBy?: string | null;
  }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({
        deletedAt: args.deletedAt ?? new Date(),
        updatedAt: new Date(),
        ...(args.updatedBy !== undefined
          ? { updatedBy: args.updatedBy }
          : {}),
      })
      .where(eq(attendees.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),

  restore: (args: {
    id: string;
    updatedBy?: string | null;
  }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({
        deletedAt: null,
        updatedAt: new Date(),
        ...(args.updatedBy !== undefined
          ? { updatedBy: args.updatedBy }
          : {}),
      })
      .where(eq(attendees.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "restore",
            "update returned no rows",
          );
        }
        return row;
      }),
});
