import {
  and,
  asc,
  count,
  eq,
  gte,
  isNotNull,
  isNull,
  lt,
  lte,
} from "drizzle-orm";
import { emailOutbox } from "../../schema/email-outbox";
import type { DbClient } from "../../types";

export const createEmailOutboxMaintenanceRepository = (db: DbClient) => ({
  /** Returns rows to `queued` when their lock is older than the lease cutoff. */
  reclaimStaleLocks: async (cutoff: Date): Promise<number> => {
    const result = await db
      .update(emailOutbox)
      .set({
        status: "queued",
        lockedAt: null,
        lockedBy: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(emailOutbox.status, "processing"),
          lt(emailOutbox.lockedAt, cutoff),
        ),
      )
      .returning({ id: emailOutbox.id });
    return result.length;
  },

  /** Clears subject/html/text for rows whose `bodyPurgeAt` has passed. */
  purgeDueBodies: async (now: Date): Promise<number> => {
    const result = await db
      .update(emailOutbox)
      .set({
        subject: null,
        html: null,
        text: null,
        bodyPurgedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          isNotNull(emailOutbox.bodyPurgeAt),
          lte(emailOutbox.bodyPurgeAt, now),
          isNull(emailOutbox.bodyPurgedAt),
        ),
      )
      .returning({ id: emailOutbox.id });
    return result.length;
  },

  /** Cancels queued rows that have never been attempted and are older than the cutoff. */
  cancelStaleQueued: async (
    cutoff: Date,
    bodyPurgeAt: Date,
  ): Promise<number> => {
    const result = await db
      .update(emailOutbox)
      .set({
        status: "cancelled",
        bodyPurgeAt,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(emailOutbox.status, "queued"),
          eq(emailOutbox.attempts, 0),
          lt(emailOutbox.createdAt, cutoff),
        ),
      )
      .returning({ id: emailOutbox.id });
    return result.length;
  },

  /** Lightweight stats for the health endpoint. */
  health: async (
    failedSince: Date,
  ): Promise<{
    queuedCount: number;
    processingCount: number;
    failedRecentCount: number;
    oldestQueuedAgeMs: number | null;
  }> => {
    const [queuedRow] = await db
      .select({ value: count() })
      .from(emailOutbox)
      .where(eq(emailOutbox.status, "queued"));
    const [processingRow] = await db
      .select({ value: count() })
      .from(emailOutbox)
      .where(eq(emailOutbox.status, "processing"));
    const [failedRow] = await db
      .select({ value: count() })
      .from(emailOutbox)
      .where(
        and(
          eq(emailOutbox.status, "failed"),
          gte(emailOutbox.failedAt, failedSince),
        ),
      );
    const [oldestRow] = await db
      .select({ createdAt: emailOutbox.createdAt })
      .from(emailOutbox)
      .where(eq(emailOutbox.status, "queued"))
      .orderBy(asc(emailOutbox.createdAt))
      .limit(1);

    const oldestQueuedAgeMs = oldestRow
      ? Date.now() - oldestRow.createdAt.getTime()
      : null;

    return {
      queuedCount: Number(queuedRow?.value ?? 0),
      processingCount: Number(processingRow?.value ?? 0),
      failedRecentCount: Number(failedRow?.value ?? 0),
      oldestQueuedAgeMs,
    };
  },
});
