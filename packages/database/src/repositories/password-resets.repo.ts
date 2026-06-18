import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type NewPasswordReset,
  type PasswordReset,
  passwordResets,
} from "../schema/password-resets";
import type { DbClient } from "../types";

export type PasswordResetsRepository = ReturnType<
  typeof createPasswordResetsRepository
>;

/** Repository factory for the `password_resets` table. */
export const createPasswordResetsRepository = (db: DbClient) => ({
  /** Creates a password-reset row from the given insert input. */
  create: (data: NewPasswordReset): Promise<PasswordReset> =>
    db
      .insert(passwordResets)
      .values(data)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "passwordResets",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Supersedes every unused and unsuperseded reset row for a user. */
  supersedeActiveForUser: async (args: {
    userId: string;
    supersededAt: Date;
  }): Promise<number> => {
    const rows = await db
      .update(passwordResets)
      .set({ supersededAt: args.supersededAt })
      .where(
        and(
          eq(passwordResets.userId, args.userId),
          isNull(passwordResets.consumedAt),
          isNull(passwordResets.supersededAt),
        ),
      )
      .returning({ id: passwordResets.id });
    return rows.length;
  },

  /** Finds a reset row by token hash; returns null when no row exists. */
  findByTokenHash: (tokenHash: string): Promise<PasswordReset | null> =>
    db
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.tokenHash, tokenHash))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Atomically marks a valid reset row used, returning null for expired or already-consumed links. */
  markConsumedIfValidByTokenHash: (args: {
    tokenHash: string;
    consumedAt: Date;
  }): Promise<PasswordReset | null> =>
    db
      .update(passwordResets)
      .set({ consumedAt: args.consumedAt })
      .where(
        and(
          eq(passwordResets.tokenHash, args.tokenHash),
          isNull(passwordResets.consumedAt),
          isNull(passwordResets.supersededAt),
          gt(passwordResets.expiresAt, args.consumedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Locks current reset rows for a user to serialize reset-token rotation. */
  lockUserResetRows: async (userId: string): Promise<void> => {
    await db.execute(
      sql`SELECT id FROM ${passwordResets} WHERE user_id = ${userId} FOR UPDATE`,
    );
  },
});
