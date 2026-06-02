import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
} from "drizzle-orm";
import { emailOutbox } from "../schema/email-outbox";
import type { DbClient } from "../types";
import type { ClaimByIdOptions, ClaimResult } from "./email-outbox.types";

const baseDueFilter = and(
  eq(emailOutbox.status, "queued"),
  isNull(emailOutbox.bodyPurgedAt),
);

export const createEmailOutboxClaimRepository = (db: DbClient) => ({
  /**
   * Claims up to `batchSize` due rows by selecting `FOR UPDATE SKIP LOCKED`
   * and atomically marking them `processing` with the worker id.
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
   * marks it `processing` with the worker id.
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
});
