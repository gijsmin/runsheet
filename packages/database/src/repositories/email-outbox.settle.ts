import { and, eq } from "drizzle-orm";
import { emailOutbox } from "../schema/email-outbox";
import type { DbClient } from "../types";
import type {
  MarkFailedInput,
  MarkSentInput,
  ScheduleRetryInput,
} from "./email-outbox.types";

export const createEmailOutboxSettleRepository = (db: DbClient) => ({
  /** Marks a worker-owned row as sent and schedules body purging. */
  markSent: async (input: MarkSentInput): Promise<boolean> => {
    const updated = await db
      .update(emailOutbox)
      .set({
        status: "sent",
        provider: input.provider,
        providerMessageId: input.providerMessageId,
        sentAt: input.sentAt,
        bodyPurgeAt: input.bodyPurgeAt,
        lockedAt: null,
        lockedBy: null,
        updatedAt: input.sentAt,
      })
      .where(
        and(
          eq(emailOutbox.id, input.id),
          eq(emailOutbox.lockedBy, input.workerId),
        ),
      )
      .returning({ id: emailOutbox.id });
    return updated.length > 0;
  },

  /** Returns a worker-owned row to queued after a transient send failure. */
  scheduleRetry: async (input: ScheduleRetryInput): Promise<boolean> => {
    const updated = await db
      .update(emailOutbox)
      .set({
        status: "queued",
        attempts: input.attempts,
        nextAttemptAt: input.nextAttemptAt,
        lastErrorCode: input.errorCode,
        lastErrorMessageRedacted: input.errorMessageRedacted,
        lockedAt: null,
        lockedBy: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(emailOutbox.id, input.id),
          eq(emailOutbox.lockedBy, input.workerId),
        ),
      )
      .returning({ id: emailOutbox.id });
    return updated.length > 0;
  },

  /** Marks a worker-owned row as permanently failed and schedules body purging. */
  markFailed: async (input: MarkFailedInput): Promise<boolean> => {
    const updated = await db
      .update(emailOutbox)
      .set({
        status: "failed",
        failedAt: input.failedAt,
        lastErrorCode: input.errorCode,
        lastErrorMessageRedacted: input.errorMessageRedacted,
        bodyPurgeAt: input.bodyPurgeAt,
        lockedAt: null,
        lockedBy: null,
        updatedAt: input.failedAt,
      })
      .where(
        and(
          eq(emailOutbox.id, input.id),
          eq(emailOutbox.lockedBy, input.workerId),
        ),
      )
      .returning({ id: emailOutbox.id });
    return updated.length > 0;
  },

  /** Releases a processing row back to queued. */
  releaseLock: async (id: string): Promise<void> => {
    await db
      .update(emailOutbox)
      .set({
        status: "queued",
        lockedAt: null,
        lockedBy: null,
        updatedAt: new Date(),
      })
      .where(eq(emailOutbox.id, id));
  },
});
