import {
  and,
  asc,
  count,
  eq,
  gte,
  inArray,
  isNotNull,
  lt,
  lte,
  or,
} from "drizzle-orm";
import type { BillingActionOutboxStatus } from "../enums";
import { throwRepoInvariant } from "../errors";
import {
  type BillingActionOutbox,
  billingActionOutbox,
  type NewBillingActionOutbox,
} from "../schema/billing-action-outbox";
import type { DbClient } from "../types";

export type BillingActionOutboxRepository = ReturnType<
  typeof createBillingActionOutboxRepository
>;

export type CreateBillingActionOutboxInput = Pick<
  NewBillingActionOutbox,
  "workspaceId" | "actionType"
> &
  Partial<
    Pick<
      NewBillingActionOutbox,
      "payload" | "stripeSubscriptionId" | "nextRetryAt"
    >
  >;

export type MarkBillingActionOutboxProcessedInput = {
  id: string;
  processedAt?: Date;
  // When set, the settle only applies if the row is still locked by this
  // worker — guards against a reclaimed-then-slow worker clobbering state.
  // Omit it from the reclaim path, which settles other workers' stale rows
  // under a FOR UPDATE lock.
  expectedLockedBy?: string | null;
};

export type ClaimBillingActionOutboxByIdOptions = {
  staleProcessingCutoff?: Date;
};

export type MarkBillingActionOutboxFailedInput = {
  id: string;
  attempts: number;
  nextRetryAt: Date;
  lastErrorRedacted: string;
  updatedAt?: Date;
  expectedLockedBy?: string | null;
};

export type MarkBillingActionOutboxExhaustedInput = {
  id: string;
  attempts: number;
  lastErrorRedacted: string;
  updatedAt?: Date;
  expectedLockedBy?: string | null;
};

const lockOwnerCondition = (id: string, expectedLockedBy?: string | null) =>
  expectedLockedBy !== undefined && expectedLockedBy !== null
    ? and(
        eq(billingActionOutbox.id, id),
        eq(billingActionOutbox.lockedBy, expectedLockedBy),
      )
    : eq(billingActionOutbox.id, id);

const activeProducerStatuses = [
  "pending",
  "processing",
  "failed",
] satisfies BillingActionOutboxStatus[];

/** Repository factory for the `billing_action_outbox` table. */
export const createBillingActionOutboxRepository = (db: DbClient) => ({
  /** Inserts a pending billing outbox action inside the producer's transaction. */
  createPending: (
    input: CreateBillingActionOutboxInput,
  ): Promise<BillingActionOutbox> =>
    db
      .insert(billingActionOutbox)
      .values({
        workspaceId: input.workspaceId,
        actionType: input.actionType,
        payload: input.payload ?? {},
        stripeSubscriptionId: input.stripeSubscriptionId ?? null,
        status: "pending",
        nextRetryAt: input.nextRetryAt ?? new Date(),
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "billingActionOutbox",
            "createPending",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds an outbox action by id. */
  findById: (id: string): Promise<BillingActionOutbox | null> =>
    db
      .select()
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds active producer work for the same workspace/action pair. */
  findActiveByWorkspaceAndAction: (input: {
    workspaceId: string;
    actionType: string;
  }): Promise<BillingActionOutbox | null> =>
    db
      .select()
      .from(billingActionOutbox)
      .where(
        and(
          eq(billingActionOutbox.workspaceId, input.workspaceId),
          eq(billingActionOutbox.actionType, input.actionType),
          inArray(billingActionOutbox.status, activeProducerStatuses),
        ),
      )
      .orderBy(asc(billingActionOutbox.createdAt))
      .limit(1)
      .then(([row]) => row ?? null),

  /**
   * Claims due pending/failed rows using `FOR UPDATE SKIP LOCKED`. Caller must
   * run this inside a `db.transaction(...)` callback.
   */
  claimDue: async (
    workerId: string,
    batchSize: number,
    now: Date,
  ): Promise<BillingActionOutbox[]> => {
    const due = await db
      .select({ id: billingActionOutbox.id })
      .from(billingActionOutbox)
      .where(
        and(
          inArray(billingActionOutbox.status, ["pending", "failed"]),
          lte(billingActionOutbox.nextRetryAt, now),
        ),
      )
      .orderBy(asc(billingActionOutbox.nextRetryAt))
      .limit(batchSize)
      .for("update", { skipLocked: true });

    if (due.length === 0) return [];
    const ids = due.map((row) => row.id);
    const order = new Map(ids.map((id, index) => [id, index]));
    const claimed = await db
      .update(billingActionOutbox)
      .set({
        status: "processing",
        lockedAt: now,
        lockedBy: workerId,
        updatedAt: now,
      })
      .where(inArray(billingActionOutbox.id, ids))
      .returning();
    return claimed.sort(
      (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  },

  /**
   * Claims one specific due `pending`/`failed` row by id (`FOR UPDATE SKIP
   * LOCKED`) and marks it `processing` — `claimDue` for a single row. Returns
   * the claimed row, or `null` when the row is missing, not due, terminal, or
   * still locked by another worker. When `staleProcessingCutoff` is provided, an
   * expired `processing` lease may be reclaimed by id. Caller must run this
   * inside a `db.transaction(...)`.
   */
  claimById: async (
    workerId: string,
    id: string,
    now: Date,
    options: ClaimBillingActionOutboxByIdOptions = {},
  ): Promise<BillingActionOutbox | null> => {
    const duePendingOrFailedFilter = and(
      inArray(billingActionOutbox.status, ["pending", "failed"]),
      lte(billingActionOutbox.nextRetryAt, now),
    );
    const staleProcessingFilter = options.staleProcessingCutoff
      ? and(
          eq(billingActionOutbox.status, "processing"),
          isNotNull(billingActionOutbox.lockedAt),
          lt(billingActionOutbox.lockedAt, options.staleProcessingCutoff),
        )
      : undefined;
    const claimableFilter = staleProcessingFilter
      ? or(duePendingOrFailedFilter, staleProcessingFilter)
      : duePendingOrFailedFilter;
    const due = await db
      .select({ id: billingActionOutbox.id })
      .from(billingActionOutbox)
      .where(and(eq(billingActionOutbox.id, id), claimableFilter))
      .limit(1)
      .for("update", { skipLocked: true });

    if (due.length === 0) return null;
    const [claimed] = await db
      .update(billingActionOutbox)
      .set({
        status: "processing",
        lockedAt: now,
        lockedBy: workerId,
        updatedAt: now,
      })
      .where(eq(billingActionOutbox.id, id))
      .returning();
    return claimed ?? null;
  },

  /**
   * Lists stale processing rows with row locks so the worker can reclaim them.
   * Caller must run this inside a `db.transaction(...)` callback.
   */
  listStaleProcessingForUpdate: (
    cutoff: Date,
    batchSize: number,
  ): Promise<BillingActionOutbox[]> =>
    db
      .select()
      .from(billingActionOutbox)
      .where(
        and(
          eq(billingActionOutbox.status, "processing"),
          lt(billingActionOutbox.lockedAt, cutoff),
        ),
      )
      .orderBy(asc(billingActionOutbox.lockedAt))
      .limit(batchSize)
      .for("update", { skipLocked: true }),

  /** Marks a claimed row processed and clears its worker lock. */
  markProcessed: async (
    input: MarkBillingActionOutboxProcessedInput,
  ): Promise<boolean> => {
    const processedAt = input.processedAt ?? new Date();
    const updated = await db
      .update(billingActionOutbox)
      .set({
        status: "processed",
        processedAt,
        lockedAt: null,
        lockedBy: null,
        updatedAt: processedAt,
      })
      .where(lockOwnerCondition(input.id, input.expectedLockedBy))
      .returning({ id: billingActionOutbox.id });
    return updated.length > 0;
  },

  /** Marks a claimed row failed with a redacted error and next retry time. */
  markFailed: async (
    input: MarkBillingActionOutboxFailedInput,
  ): Promise<boolean> => {
    const updatedAt = input.updatedAt ?? new Date();
    const updated = await db
      .update(billingActionOutbox)
      .set({
        status: "failed",
        attempts: input.attempts,
        nextRetryAt: input.nextRetryAt,
        lastErrorRedacted: input.lastErrorRedacted,
        lockedAt: null,
        lockedBy: null,
        updatedAt,
      })
      .where(lockOwnerCondition(input.id, input.expectedLockedBy))
      .returning({ id: billingActionOutbox.id });
    return updated.length > 0;
  },

  /** Marks a claimed row exhausted so automatic retries stop. */
  markExhausted: async (
    input: MarkBillingActionOutboxExhaustedInput,
  ): Promise<boolean> => {
    const updatedAt = input.updatedAt ?? new Date();
    const updated = await db
      .update(billingActionOutbox)
      .set({
        status: "exhausted",
        attempts: input.attempts,
        lastErrorRedacted: input.lastErrorRedacted,
        lockedAt: null,
        lockedBy: null,
        updatedAt,
      })
      .where(lockOwnerCondition(input.id, input.expectedLockedBy))
      .returning({ id: billingActionOutbox.id });
    return updated.length > 0;
  },

  /** Operator/test helper: resets a row so it can be retried by the worker. */
  resetForRetry: (input: {
    id: string;
    nextRetryAt?: Date;
    updatedAt?: Date;
  }): Promise<void> => {
    const updatedAt = input.updatedAt ?? new Date();
    return db
      .update(billingActionOutbox)
      .set({
        status: "pending",
        attempts: 0,
        nextRetryAt: input.nextRetryAt ?? updatedAt,
        lockedAt: null,
        lockedBy: null,
        lastErrorRedacted: null,
        processedAt: null,
        updatedAt,
      })
      .where(eq(billingActionOutbox.id, input.id))
      .then(() => undefined);
  },

  /** Lightweight stats for the outbox health/alerting endpoint. */
  health: async (
    failedSince: Date,
  ): Promise<{
    pendingCount: number;
    processingCount: number;
    failedRecentCount: number;
    exhaustedCount: number;
    oldestPendingAgeMs: number | null;
  }> => {
    const [pendingRow] = await db
      .select({ value: count() })
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.status, "pending"));
    const [processingRow] = await db
      .select({ value: count() })
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.status, "processing"));
    const [failedRow] = await db
      .select({ value: count() })
      .from(billingActionOutbox)
      .where(
        and(
          eq(billingActionOutbox.status, "failed"),
          gte(billingActionOutbox.updatedAt, failedSince),
        ),
      );
    const [exhaustedRow] = await db
      .select({ value: count() })
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.status, "exhausted"));
    const [oldestRow] = await db
      .select({ createdAt: billingActionOutbox.createdAt })
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.status, "pending"))
      .orderBy(asc(billingActionOutbox.createdAt))
      .limit(1);

    const oldestPendingAgeMs = oldestRow
      ? Date.now() - oldestRow.createdAt.getTime()
      : null;

    return {
      pendingCount: Number(pendingRow?.value ?? 0),
      processingCount: Number(processingRow?.value ?? 0),
      failedRecentCount: Number(failedRow?.value ?? 0),
      exhaustedCount: Number(exhaustedRow?.value ?? 0),
      oldestPendingAgeMs,
    };
  },

  /** For tests and operator-style assertions: lists rows in creation order. */
  listAll: (): Promise<BillingActionOutbox[]> =>
    db
      .select()
      .from(billingActionOutbox)
      .orderBy(asc(billingActionOutbox.createdAt)),
});
