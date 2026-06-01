import { and, count, eq, gt, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EmailVerification,
  emailVerifications,
  type NewEmailVerification,
} from "../schema/email-verifications";
import type { DbClient } from "../types";

export type EmailVerificationsRepository = ReturnType<
  typeof createEmailVerificationsRepository
>;

/** Repository factory for the `email_verifications` table. */
export const createEmailVerificationsRepository = (db: DbClient) => ({
  /** Creates an email-verification row from the given insert input. */
  create: (data: NewEmailVerification): Promise<EmailVerification> =>
    db
      .insert(emailVerifications)
      .values(data)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "emailVerifications",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Creates a row, returning null only when the token hash already exists. */
  createIgnoringTokenHashConflict: (
    data: NewEmailVerification,
  ): Promise<EmailVerification | null> =>
    db
      .insert(emailVerifications)
      .values(data)
      .onConflictDoNothing({ target: emailVerifications.tokenHash })
      .returning()
      .then(([row]) => row ?? null),

  /** Supersedes every unconsumed and unsuperseded verification row for a user. */
  supersedeActiveForUser: async (args: {
    userId: string;
    supersededAt: Date;
  }): Promise<number> => {
    const rows = await db
      .update(emailVerifications)
      .set({ supersededAt: args.supersededAt })
      .where(
        and(
          eq(emailVerifications.userId, args.userId),
          isNull(emailVerifications.consumedAt),
          isNull(emailVerifications.supersededAt),
        ),
      )
      .returning({ id: emailVerifications.id });
    return rows.length;
  },

  /** Finds a verification row by token hash; returns null when no row exists. */
  findByTokenHash: (tokenHash: string): Promise<EmailVerification | null> =>
    db
      .select()
      .from(emailVerifications)
      .where(eq(emailVerifications.tokenHash, tokenHash))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Atomically consumes an active unexpired row, returning null for stale links. */
  consumeIfActive: (args: {
    id: string;
    consumedAt: Date;
  }): Promise<EmailVerification | null> =>
    db
      .update(emailVerifications)
      .set({ consumedAt: args.consumedAt })
      .where(
        and(
          eq(emailVerifications.id, args.id),
          isNull(emailVerifications.consumedAt),
          isNull(emailVerifications.supersededAt),
          gt(emailVerifications.expiresAt, args.consumedAt),
        ),
      )
      .returning()
      .then(([row]) => row ?? null),

  /** Counts manual verification rows created for a user since the given time. */
  countCreatedForUserSince: async (args: {
    userId: string;
    since: Date;
  }): Promise<number> => {
    const [row] = await db
      .select({ value: count() })
      .from(emailVerifications)
      .where(
        and(
          eq(emailVerifications.userId, args.userId),
          isNotNull(emailVerifications.requestedIp),
          gte(emailVerifications.createdAt, args.since),
        ),
      );
    return Number(row?.value ?? 0);
  },

  /** Counts verification rows created from an IP since the given time. */
  countCreatedForIpSince: async (args: {
    requestedIp: string;
    since: Date;
  }): Promise<number> => {
    const [row] = await db
      .select({ value: count() })
      .from(emailVerifications)
      .where(
        and(
          eq(emailVerifications.requestedIp, args.requestedIp),
          gte(emailVerifications.createdAt, args.since),
        ),
      );
    return Number(row?.value ?? 0);
  },

  /** Serializes manual resend rate-limit checks for the user and IP buckets. */
  lockRequestRateLimitBuckets: async (args: {
    userId: string;
    requestedIp: string;
  }): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`email_verification_request:user:${args.userId}`}, 0::bigint))`,
    );
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`email_verification_request:ip:${args.requestedIp}`}, 0::bigint))`,
    );
  },

  /** Locks current verification rows for a user to serialize token rotation. */
  lockUserVerificationRows: async (userId: string): Promise<void> => {
    await db.execute(
      sql`SELECT id FROM ${emailVerifications} WHERE user_id = ${userId} FOR UPDATE`,
    );
  },
});
