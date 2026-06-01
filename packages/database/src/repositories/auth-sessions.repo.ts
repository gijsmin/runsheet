import { and, desc, eq, gt, isNull, ne, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type AuthSession,
  authSessions,
  type NewAuthSession,
} from "../schema/auth-sessions";
import type { DbClient } from "../types";

export type AuthSessionsRepository = ReturnType<
  typeof createAuthSessionsRepository
>;

/** Repository factory for the `auth_sessions` table. */
export const createAuthSessionsRepository = (db: DbClient) => ({
  /** Creates an auth session row from the given new-session input. */
  create: (data: NewAuthSession): Promise<AuthSession> =>
    db
      .insert(authSessions)
      .values(data)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "authSessions",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds an auth session by id; returns null when missing. */
  findById: (id: string): Promise<AuthSession | null> =>
    db
      .select()
      .from(authSessions)
      .where(eq(authSessions.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists up to 25 active, unexpired auth sessions for a user, newest first. */
  listActiveByUser: (args: {
    userId: string;
    now: Date;
  }): Promise<AuthSession[]> =>
    db
      .select()
      .from(authSessions)
      .where(
        and(
          eq(authSessions.userId, args.userId),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, args.now),
        ),
      )
      .orderBy(desc(authSessions.createdAt), desc(authSessions.id))
      .limit(25),

  /** Rotates a refresh token only when the presented hash is still current, active, and unexpired. */
  rotateRefreshByHash: (args: {
    currentHash: string;
    newHash: string;
    newExpiresAt: Date;
  }): Promise<AuthSession | null> =>
    db
      .update(authSessions)
      .set({
        refreshTokenHash: args.newHash,
        expiresAt: args.newExpiresAt,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(authSessions.refreshTokenHash, args.currentHash),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, sql`now()`),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Marks a session revoked by stamping `revokedAt`. */
  revoke: async (id: string): Promise<void> => {
    const now = new Date();
    await db
      .update(authSessions)
      .set({ revokedAt: now, updatedAt: now })
      .where(eq(authSessions.id, id));
  },

  /** Revokes one active session only when it belongs to the requested user. */
  revokeByIdForUser: (args: {
    id: string;
    userId: string;
    now: Date;
  }): Promise<AuthSession | null> =>
    db
      .update(authSessions)
      .set({ revokedAt: args.now, updatedAt: args.now })
      .where(
        and(
          eq(authSessions.id, args.id),
          eq(authSessions.userId, args.userId),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, args.now),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Marks all of a user's currently active sessions revoked. */
  revokeAllForUser: async (userId: string): Promise<void> => {
    const now = new Date();
    await db
      .update(authSessions)
      .set({ revokedAt: now, updatedAt: now })
      .where(
        and(eq(authSessions.userId, userId), isNull(authSessions.revokedAt)),
      );
  },

  /** Marks all active sessions except the given current session revoked. */
  revokeAllForUserExceptSession: async (args: {
    userId: string;
    sessionId: string;
    now: Date;
  }): Promise<number> => {
    const rows = await db
      .update(authSessions)
      .set({ revokedAt: args.now, updatedAt: args.now })
      .where(
        and(
          eq(authSessions.userId, args.userId),
          ne(authSessions.id, args.sessionId),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, args.now),
        ),
      )
      .returning({ id: authSessions.id });
    return rows.length;
  },
});
