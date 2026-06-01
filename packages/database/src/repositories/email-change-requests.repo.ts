import { and, count, eq, gt, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EmailChangeRequest,
  emailChangeRequests,
  type NewEmailChangeRequest,
} from "../schema/email-change-requests";
import type { DbClient } from "../types";

export type EmailChangeRequestsRepository = ReturnType<
  typeof createEmailChangeRequestsRepository
>;

/** Repository factory for the `email_change_requests` table. */
export const createEmailChangeRequestsRepository = (db: DbClient) => ({
  /** Creates an email-change request row from the given insert input. */
  create: (data: NewEmailChangeRequest): Promise<EmailChangeRequest> =>
    db
      .insert(emailChangeRequests)
      .values(data)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "emailChangeRequests",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Creates a row; returns null on UNIQUE conflict against either token hash. */
  createIgnoringTokenHashConflict: (
    data: NewEmailChangeRequest,
  ): Promise<EmailChangeRequest | null> =>
    db
      .insert(emailChangeRequests)
      .values(data)
      .onConflictDoNothing()
      .returning()
      .then(([row]) => row ?? null),

  /** Supersedes every active (un-terminal) request row for a user. */
  supersedeActiveForUser: async (args: {
    userId: string;
    supersededAt: Date;
  }): Promise<number> => {
    const rows = await db
      .update(emailChangeRequests)
      .set({ supersededAt: args.supersededAt })
      .where(
        and(
          eq(emailChangeRequests.userId, args.userId),
          isNull(emailChangeRequests.consumedAt),
          isNull(emailChangeRequests.cancelledAt),
          isNull(emailChangeRequests.supersededAt),
        ),
      )
      .returning({ id: emailChangeRequests.id });
    return rows.length;
  },

  /** Returns the active unexpired request for a user, or null. */
  findActiveByUserId: (userId: string): Promise<EmailChangeRequest | null> =>
    db
      .select()
      .from(emailChangeRequests)
      .where(
        and(
          eq(emailChangeRequests.userId, userId),
          isNull(emailChangeRequests.consumedAt),
          isNull(emailChangeRequests.cancelledAt),
          isNull(emailChangeRequests.supersededAt),
          gt(emailChangeRequests.expiresAt, sql`now()`),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a request row by confirmation token hash; returns null when no row exists. */
  findByTokenHash: (tokenHash: string): Promise<EmailChangeRequest | null> =>
    db
      .select()
      .from(emailChangeRequests)
      .where(eq(emailChangeRequests.tokenHash, tokenHash))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a request row by cancel-link token hash; returns null when no row exists. */
  findByCancelTokenHash: (
    cancelTokenHash: string,
  ): Promise<EmailChangeRequest | null> =>
    db
      .select()
      .from(emailChangeRequests)
      .where(eq(emailChangeRequests.cancelTokenHash, cancelTokenHash))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Atomically consumes an active unexpired row, returning null for stale links. */
  consumeIfActive: (args: {
    id: string;
    consumedAt: Date;
  }): Promise<EmailChangeRequest | null> =>
    db
      .update(emailChangeRequests)
      .set({ consumedAt: args.consumedAt })
      .where(
        and(
          eq(emailChangeRequests.id, args.id),
          isNull(emailChangeRequests.consumedAt),
          isNull(emailChangeRequests.cancelledAt),
          isNull(emailChangeRequests.supersededAt),
          gt(emailChangeRequests.expiresAt, args.consumedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Atomically cancels an active row, returning null when nothing was changed. */
  cancelIfActive: (args: {
    id: string;
    cancelledAt: Date;
  }): Promise<EmailChangeRequest | null> =>
    db
      .update(emailChangeRequests)
      .set({ cancelledAt: args.cancelledAt })
      .where(
        and(
          eq(emailChangeRequests.id, args.id),
          isNull(emailChangeRequests.consumedAt),
          isNull(emailChangeRequests.cancelledAt),
          isNull(emailChangeRequests.supersededAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Counts requests created for a user since the given time. */
  countCreatedForUserSince: async (args: {
    userId: string;
    since: Date;
  }): Promise<number> => {
    const [row] = await db
      .select({ value: count() })
      .from(emailChangeRequests)
      .where(
        and(
          eq(emailChangeRequests.userId, args.userId),
          gte(emailChangeRequests.createdAt, args.since),
        ),
      );
    return Number(row?.value ?? 0);
  },

  /** Counts requests created from an IP since the given time. */
  countCreatedForIpSince: async (args: {
    requestedIp: string;
    since: Date;
  }): Promise<number> => {
    const [row] = await db
      .select({ value: count() })
      .from(emailChangeRequests)
      .where(
        and(
          eq(emailChangeRequests.requestedIp, args.requestedIp),
          isNotNull(emailChangeRequests.requestedIp),
          gte(emailChangeRequests.createdAt, args.since),
        ),
      );
    return Number(row?.value ?? 0);
  },

  /** Serializes per-user and per-IP rate-limit checks via advisory locks. */
  lockRequestRateLimitBuckets: async (args: {
    userId: string;
    requestedIp: string;
  }): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`email_change_request:user:${args.userId}`}, 0::bigint))`,
    );
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`email_change_request:ip:${args.requestedIp}`}, 0::bigint))`,
    );
  },

  /** Locks current request rows for a user to serialize token rotation. */
  lockUserRequestRows: async (userId: string): Promise<void> => {
    await db.execute(
      sql`SELECT id FROM ${emailChangeRequests} WHERE user_id = ${userId} FOR UPDATE`,
    );
  },
});
