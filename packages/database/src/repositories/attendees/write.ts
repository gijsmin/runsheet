import { eq, type SQL, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type Attendee, attendees, type NewAttendee } from "../../schema";
import type { DbClient } from "../../types";
import { assertRowMatchesOrder } from "../orders.repo";
import type { CreateAttendeeInput, UpdateAttendeeInput } from "./types";

/** Repository fragment for attendee creation and lifecycle writes. */
export const createAttendeesWriteRepository = (db: DbClient) => ({
  /** Inserts an attendee row; order attachment is scope-guarded. */
  create: async (input: CreateAttendeeInput): Promise<Attendee> => {
    if (input.orderId) {
      await assertRowMatchesOrder(db, {
        orderId: input.orderId,
        workspaceId: input.workspaceId,
        eventId: input.eventId,
      });
    }
    return db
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
      });
  },

  update: (id: string, input: UpdateAttendeeInput): Promise<Attendee> => {
    const patch: Omit<Partial<NewAttendee>, "reviewNote"> & {
      reviewNote?: string | null | SQL;
    } = {
      updatedAt: new Date(),
    };
    if (input.guestlistId !== undefined) patch.guestlistId = input.guestlistId;
    if (input.name !== undefined) patch.name = input.name;
    if (input.email !== undefined) patch.email = input.email;
    if (input.status !== undefined) patch.status = input.status;
    if (input.reviewNote !== undefined) {
      patch.reviewNote = input.reviewNote;
    } else if (input.status !== undefined && input.status !== "declined") {
      // Leaving `declined` clears the current reviewer note (spec 0032 D6);
      // the note belongs to the declined state and history stays in activity.
      patch.reviewNote = sql`case when ${attendees.status} = 'declined' then null else ${attendees.reviewNote} end`;
    }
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
        ...(args.updatedBy !== undefined ? { updatedBy: args.updatedBy } : {}),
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
        ...(args.updatedBy !== undefined ? { updatedBy: args.updatedBy } : {}),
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

  /**
   * Records an external briefing open (spec 0037): sets `accessed_at = now()` and
   * increments `access_count` on every open. The activity-event debounce lives in
   * the briefing layer, not here; this does not bump `updated_at` (open tracking
   * is not an attendee edit).
   */
  touchExternalAccess: (id: string): Promise<void> =>
    db
      .update(attendees)
      .set({
        accessedAt: new Date(),
        accessCount: sql`${attendees.accessCount} + 1`,
      })
      .where(eq(attendees.id, id))
      .then(() => undefined),

  /**
   * Sets/replaces the attendee's external access key in a single atomic update
   * (spec 0037 issuance/regeneration; last-writer-wins). Throws on the partial-
   * unique collision so the caller can retry generation — never silently
   * overwrites a colliding key.
   */
  setAccessKey: (args: { id: string; accessKey: string }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({ accessKey: args.accessKey, updatedAt: new Date() })
      .where(eq(attendees.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "setAccessKey",
            "update returned no rows",
          );
        }
        return row;
      }),
});
