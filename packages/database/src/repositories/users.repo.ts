import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import { files } from "../schema/files";
import { type NewUser, type User, users } from "../schema/users";
import type { DbClient } from "../types";

export type UsersRepository = ReturnType<typeof createUsersRepository>;

/** Repository factory for the `users` table. */
export const createUsersRepository = (db: DbClient) => ({
  /** Finds a user by id; returns null when missing. */
  findById: (id: string): Promise<User | null> =>
    db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds users by id; returns matching rows in no particular order. */
  findByIds: (args: { ids: readonly string[] }): Promise<User[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(users)
      .where(inArray(users.id, [...args.ids]));
  },

  /** Finds a user by exact email match; the caller must normalize. */
  findByEmail: (email: string): Promise<User | null> =>
    db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Locks a user row by id for transaction-level user-scoped serialization. */
  lockById: async (id: string): Promise<User | null> => {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1)
      .for("update");
    return row ?? null;
  },

  /** Creates a user profile row with optional name fields defaulted to null. */
  create: (
    data: Pick<NewUser, "email"> &
      Partial<Pick<NewUser, "firstName" | "lastName" | "emailVerifiedAt">>,
  ): Promise<User> =>
    db
      .insert(users)
      .values({
        email: data.email,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        emailVerifiedAt: data.emailVerifiedAt ?? null,
      })
      .returning()
      .then(([row]) => {
        if (!row)
          return throwRepoInvariant(
            "users",
            "create",
            "insert returned no rows",
          );
        return row;
      }),

  /** Sets or clears the user avatar file FK, guarded so deleted/non-uploaded files cannot be linked during races. */
  setAvatarFileId: (args: {
    id: string;
    fileId: string | null;
    updatedAt?: Date;
  }): Promise<User | null> =>
    db
      .update(users)
      .set({
        avatarFileId: args.fileId,
        updatedAt: args.updatedAt ?? new Date(),
      })
      .where(
        sql`${users.id} = ${args.id} AND (${args.fileId}::uuid IS NULL OR EXISTS (
          SELECT 1 FROM ${files}
          WHERE ${files.id} = ${args.fileId}
            AND ${files.kind} = 'user_avatar'
            AND ${files.userId} = ${users.id}
            AND ${files.status} = 'uploaded'
            AND ${files.deletedAt} IS NULL
        ))`,
      )
      .returning()
      .then(([row]) => row ?? null),

  /**
   * Atomically rewrites a user's email and marks it verified at the given
   * time. Used by the email-change confirmation flow after the password
   * identity row has been updated under the same transaction.
   */
  updateEmailAndMarkVerified: async (args: {
    id: string;
    email: string;
    verifiedAt: Date;
  }): Promise<User | null> => {
    const [updated] = await db
      .update(users)
      .set({
        email: args.email,
        emailVerifiedAt: args.verifiedAt,
        updatedAt: args.verifiedAt,
      })
      .where(eq(users.id, args.id))
      .returning();
    return updated ?? null;
  },

  /** Sets email verification time only when the current value is null. */
  markEmailVerifiedIfNull: async (args: {
    userId: string;
    verifiedAt: Date;
  }): Promise<User | null> => {
    const [updated] = await db
      .update(users)
      .set({
        emailVerifiedAt: args.verifiedAt,
        updatedAt: args.verifiedAt,
      })
      .where(and(eq(users.id, args.userId), isNull(users.emailVerifiedAt)))
      .returning();
    if (updated) return updated;
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, args.userId))
      .limit(1);
    return row ?? null;
  },

  /**
   * Patches editable profile fields on the user row. Only fields present
   * (i.e. !== undefined) are written. An empty patch short-circuits to a
   * plain read so `updatedAt` is left alone.
   */
  updateFields: (
    id: string,
    patch: {
      firstName?: string | null;
      lastName?: string | null;
      language?: "en";
      timezone?: string | null;
    },
  ): Promise<User | null> => {
    const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
    if (entries.length === 0) {
      return db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1)
        .then(([row]) => row ?? null);
    }
    return db
      .update(users)
      .set({ ...Object.fromEntries(entries), updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning()
      .then(([row]) => row ?? null);
  },
});
