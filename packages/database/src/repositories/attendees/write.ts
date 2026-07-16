import { eq, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type Attendee, attendees, type NewAttendee } from "../../schema";
import type { DbClient } from "../../types";
import type { CreateAttendeeInput, UpdateAttendeeInput } from "./types";

/**
 * Offline-sync change counter (see schema): every write that bumps `updated_at`
 * bumps `version` with it, so `(updated_at, id)` stays a complete watermark.
 * The watermark comes from the DATABASE clock — app-clock timestamps skew
 * across instances and can land behind an already-issued sync cursor, which
 * the keyset pull would then never see.
 */
const bumpVersion = sql`${attendees.version} + 1`;
const dbNow = sql`now()`;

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
    const patch: Partial<NewAttendee> = {};
    if (input.guestlistId !== undefined) patch.guestlistId = input.guestlistId;
    if (input.name !== undefined) patch.name = input.name;
    if (input.email !== undefined) patch.email = input.email;
    if (input.status !== undefined) patch.status = input.status;
    if (input.updatedBy !== undefined) {
      patch.updatedBy = input.updatedBy;
    }
    return db
      .update(attendees)
      .set({ ...patch, updatedAt: dbNow, version: bumpVersion })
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

  /**
   * Bumps `version` + `updated_at` (+ `updated_by`) without changing any other
   * column. Called inside the mutation's transaction by attendee-affecting
   * writes that only touch child tables (check-ins, custom-field values, dates,
   * assigned items), so the offline-sync watermark still moves.
   */
  touch: (id: string, args: { updatedBy: string | null }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({
        version: bumpVersion,
        updatedAt: dbNow,
        updatedBy: args.updatedBy,
      })
      .where(eq(attendees.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "touch",
            "update returned no rows",
          );
        }
        return row;
      }),

  softDelete: (args: {
    id: string;
    deletedAt?: Date;
    updatedBy?: string | null;
  }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({
        deletedAt: args.deletedAt ?? new Date(),
        updatedAt: dbNow,
        version: bumpVersion,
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
        updatedAt: dbNow,
        version: bumpVersion,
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
      .set({
        accessKey: args.accessKey,
        updatedAt: dbNow,
        version: bumpVersion,
      })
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
