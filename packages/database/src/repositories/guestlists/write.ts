import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { guestlists, type NewGuestlist } from "../../schema";
import type { DbClient } from "../../types";
import type { CreateGuestlistInput, UpdateGuestlistInput } from "./types";

/** Write-model mutations for creating and updating guestlists. */
export const createGuestlistWriteRepository = (db: DbClient) => ({
  create: (input: CreateGuestlistInput) =>
    db
      .insert(guestlists)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "guestlists",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  createIfSlugAvailable: (input: CreateGuestlistInput) =>
    db
      .insert(guestlists)
      .values(input)
      .onConflictDoNothing({ target: [guestlists.eventId, guestlists.slug] })
      .returning()
      .then(([row]) => row ?? null),

  update: (id: string, input: UpdateGuestlistInput) => {
    const patch: Partial<NewGuestlist> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.slug !== undefined) patch.slug = input.slug;
    if (input.codePrefix !== undefined) patch.codePrefix = input.codePrefix;
    if (input.description !== undefined) patch.description = input.description;
    if (input.color !== undefined) patch.color = input.color;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(guestlists)
      .set(patch)
      .where(eq(guestlists.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "guestlists",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  setStatus: (args: {
    id: string;
    status: "active" | "archived";
    archivedAt?: Date | null;
    updatedAt?: Date;
    updatedByUserId?: string | null;
  }) => {
    const patch: Partial<NewGuestlist> = {
      status: args.status,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedByUserId !== undefined) {
      patch.updatedByUserId = args.updatedByUserId;
    }
    return db
      .update(guestlists)
      .set(patch)
      .where(eq(guestlists.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "guestlists",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },
});
