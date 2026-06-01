import {
  and,
  asc,
  count,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
} from "drizzle-orm";
import { throwRepoInvariant } from "../errors";
import {
  type EmailOutbox,
  type EmailOutboxMetadata,
  emailOutbox,
  type NewEmailOutbox,
} from "../schema/email-outbox";
import type { DbClient } from "../types";

export type InsertQueuedInput = {
  templateKey: string;
  templateVersion: number;
  recipientEmail: string;
  recipientHash: string;
  fromAddress: string;
  replyTo?: string | null;
  subject: string;
  html: string;
  text: string;
  maxAttempts?: number;
  nextAttemptAt?: Date;
  dedupeKey?: string | null;
  metadata?: EmailOutboxMetadata | null;
};

export type InsertQueuedResult = {
  row: EmailOutbox;
  deduped: boolean;
};

export type ClaimResult = EmailOutbox;

export type ClaimByIdOptions = {
  staleProcessingCutoff?: Date;
};

export type MarkSentInput = {
  id: string;
  workerId: string;
  provider: NonNullable<EmailOutbox["provider"]>;
  providerMessageId: string | null;
  sentAt: Date;
  bodyPurgeAt: Date;
};

export type ScheduleRetryInput = {
  id: string;
  workerId: string;
  attempts: number;
  nextAttemptAt: Date;
  errorCode: string;
  errorMessageRedacted: string;
};

export type MarkFailedInput = {
  id: string;
  workerId: string;
  failedAt: Date;
  errorCode: string;
  errorMessageRedacted: string;
  bodyPurgeAt: Date;
};

export type EmailOutboxRepository = ReturnType<
  typeof createEmailOutboxRepository
>;

const baseDueFilter = and(
  eq(emailOutbox.status, "queued"),
  isNull(emailOutbox.bodyPurgedAt),
);

/**
 * Repository for the `email_outbox` table. Mutators are intended to run inside
 * a `db.transaction(...)` callback. The two-phase claim relies on `FOR UPDATE
 * SKIP LOCKED` to coordinate multiple workers safely.
 */
export const createEmailOutboxRepository = (db: DbClient) => ({
  /**
   * Inserts a queued row. When `dedupeKey` is non-null and a row with the same
   * key already exists, this is a no-op and returns `{ deduped: true }` with the
   * existing row.
   */
  insertQueued: async (
    input: InsertQueuedInput,
  ): Promise<InsertQueuedResult> => {
    const values: NewEmailOutbox = {
      templateKey: input.templateKey,
      templateVersion: input.templateVersion,
      recipientEmail: input.recipientEmail,
      recipientHash: input.recipientHash,
      fromAddress: input.fromAddress,
      replyTo: input.replyTo ?? null,
      subject: input.subject,
      html: input.html,
      text: input.text,
      status: "queued",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? 5,
      nextAttemptAt: input.nextAttemptAt ?? new Date(),
      dedupeKey: input.dedupeKey ?? null,
      metadata: input.metadata ?? null,
    };

    if (!values.dedupeKey) {
      const [inserted] = await db
        .insert(emailOutbox)
        .values(values)
        .returning();
      if (!inserted) {
        return throwRepoInvariant(
          "emailOutbox",
          "insertQueued",
          "insert returned no rows",
        );
      }
      return { row: inserted, deduped: false };
    }

    const [inserted] = await db
      .insert(emailOutbox)
      .values(values)
      // `dedupe_key` is protected by a partial unique index (`IS NOT NULL`),
      // so Postgres cannot use `ON CONFLICT (dedupe_key)`. A generic
      // `DO NOTHING` still safely collapses the dedupe race here because this
      // insert has no other expected unique conflicts.
      .onConflictDoNothing()
      .returning();
    if (inserted) {
      return { row: inserted, deduped: false };
    }
    const [existing] = await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.dedupeKey, values.dedupeKey))
      .limit(1);
    if (!existing) {
      return throwRepoInvariant(
        "emailOutbox",
        "insertQueued",
        "dedupe conflict but existing row not found",
      );
    }
    return { row: existing, deduped: true };
  },

  findById: async (id: string): Promise<EmailOutbox | null> => {
    const [row] = await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.id, id))
      .limit(1);
    return row ?? null;
  },

  /**
   * Claims up to `batchSize` due rows by selecting `FOR UPDATE SKIP LOCKED`
   * and atomically marking them `processing` with the worker id. Caller must
   * run this inside a `db.transaction(...)`.
   */
  claimDue: async (
    workerId: string,
    batchSize: number,
    now: Date,
  ): Promise<ClaimResult[]> => {
    const due = await db
      .select({ id: emailOutbox.id })
      .from(emailOutbox)
      .where(and(baseDueFilter, lte(emailOutbox.nextAttemptAt, now)))
      .orderBy(asc(emailOutbox.nextAttemptAt))
      .limit(batchSize)
      .for("update", { skipLocked: true });

    if (due.length === 0) return [];
    const ids = due.map((r) => r.id);
    const order = new Map(ids.map((id, index) => [id, index]));
    const claimed = await db
      .update(emailOutbox)
      .set({
        status: "processing",
        lockedAt: now,
        lockedBy: workerId,
        updatedAt: now,
      })
      .where(inArray(emailOutbox.id, ids))
      .returning();
    return claimed.sort(
      (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  },

  /**
   * Claims one specific due+`queued` row by id (`FOR UPDATE SKIP LOCKED`) and
   * marks it `processing` with the worker id — `claimDue` for a single row.
   * Returns the claimed row, or `null` when the row is missing, not due, already
   * terminal, or still locked by another worker. When `staleProcessingCutoff` is
   * provided, an expired `processing` lease may be reclaimed by id. Caller must
   * run this inside a `db.transaction(...)`.
   */
  claimById: async (
    workerId: string,
    id: string,
    now: Date,
    options: ClaimByIdOptions = {},
  ): Promise<ClaimResult | null> => {
    const dueQueuedFilter = and(
      baseDueFilter,
      lte(emailOutbox.nextAttemptAt, now),
    );
    const staleProcessingFilter = options.staleProcessingCutoff
      ? and(
          eq(emailOutbox.status, "processing"),
          isNull(emailOutbox.bodyPurgedAt),
          isNotNull(emailOutbox.lockedAt),
          lt(emailOutbox.lockedAt, options.staleProcessingCutoff),
        )
      : undefined;
    const claimableFilter = staleProcessingFilter
      ? or(dueQueuedFilter, staleProcessingFilter)
      : dueQueuedFilter;
    const due = await db
      .select({ id: emailOutbox.id })
      .from(emailOutbox)
      .where(and(eq(emailOutbox.id, id), claimableFilter))
      .limit(1)
      .for("update", { skipLocked: true });

    if (due.length === 0) return null;
    const [claimed] = await db
      .update(emailOutbox)
      .set({
        status: "processing",
        lockedAt: now,
        lockedBy: workerId,
        updatedAt: now,
      })
      .where(eq(emailOutbox.id, id))
      .returning();
    return claimed ?? null;
  },

  // Settle methods gate on `(id, locked_by)` and return whether the caller
  // still owned the lease, so a worker whose lease was reclaimed mid-send
  // cannot clobber the new owner's state.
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

  /** For tests: list rows by recipient hash. */
  listByRecipientHash: async (recipientHash: string): Promise<EmailOutbox[]> =>
    db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.recipientHash, recipientHash))
      .orderBy(asc(emailOutbox.createdAt)),

  /** For tests: list all rows. */
  listAll: async (): Promise<EmailOutbox[]> =>
    db.select().from(emailOutbox).orderBy(asc(emailOutbox.createdAt)),
});
