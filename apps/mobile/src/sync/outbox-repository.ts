import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { outboxOperations, syncConflicts } from "@/db/schema";
import { CONNECTIVITY_CATEGORIES } from "./error-classification";
import type {
  BaselineSnapshot,
  OutboxOperationType,
  OutboxRow,
} from "./outbox-types";

const nowIso = () => new Date().toISOString();

/** Works inside a caller-owned transaction or directly on the db handle. */
type DbLike = Pick<AppDb, "select" | "insert" | "update" | "delete">;

export type NewOutboxOperation = {
  type: OutboxOperationType;
  accountId: string;
  workspaceId: string;
  eventId: string;
  entityLocalId: string;
  entityServerId: string | null;
  payload: unknown;
  baseline: BaselineSnapshot | null;
  idempotencyKey: string;
  operationKey: string;
};

/** Appends an operation. Throws on a duplicate ACTIVE operationKey (double-tap guard). */
export const appendOperation = (
  db: DbLike,
  operation: NewOutboxOperation,
): void => {
  db.insert(outboxOperations)
    .values({
      type: operation.type,
      accountId: operation.accountId,
      workspaceId: operation.workspaceId,
      eventId: operation.eventId,
      entityLocalId: operation.entityLocalId,
      entityServerId: operation.entityServerId,
      payloadJson: JSON.stringify(operation.payload),
      baselineJson:
        operation.baseline === null ? null : JSON.stringify(operation.baseline),
      idempotencyKey: operation.idempotencyKey,
      operationKey: operation.operationKey,
      status: "pending",
      createdAt: nowIso(),
    })
    .run();
};

/** All non-acked operations for one entity, oldest first. */
export const listOperationsForEntity = (
  db: DbLike,
  entityLocalId: string,
): OutboxRow[] =>
  db
    .select()
    .from(outboxOperations)
    .where(eq(outboxOperations.entityLocalId, entityLocalId))
    .orderBy(asc(outboxOperations.id))
    .all();

/**
 * Next operation to send: oldest due pending op whose entity has no earlier
 * unacknowledged operation. Acked ops are deleted, so "no lower id for the
 * same entity" is both strict per-entity FIFO and blocked-behind-failure.
 */
export const nextDispatchable = (
  db: DbLike,
  now: string,
  scope: { accountId: string; workspaceId: string; eventId: string | null },
): OutboxRow | null => {
  const rows = db
    .select()
    .from(outboxOperations)
    .where(
      and(
        eq(outboxOperations.accountId, scope.accountId),
        eq(outboxOperations.workspaceId, scope.workspaceId),
        ...(scope.eventId === null
          ? []
          : [eq(outboxOperations.eventId, scope.eventId)]),
        eq(outboxOperations.status, "pending"),
        sql`(${outboxOperations.nextAttemptAt} IS NULL OR ${outboxOperations.nextAttemptAt} <= ${now})`,
        sql`NOT EXISTS (
          SELECT 1 FROM ${outboxOperations} AS earlier
          WHERE earlier.entity_local_id = ${outboxOperations.entityLocalId}
            AND earlier.id < ${outboxOperations.id}
        )`,
        sql`NOT EXISTS (
          SELECT 1 FROM ${syncConflicts} AS unresolved
          WHERE unresolved.entity_local_id = ${outboxOperations.entityLocalId}
            AND unresolved.resolved_at IS NULL
        )`,
      ),
    )
    .orderBy(asc(outboxOperations.id))
    .limit(1)
    .all();
  return rows[0] ?? null;
};

export const markInflight = (db: DbLike, id: number): void => {
  db.update(outboxOperations)
    .set({
      status: "inflight",
      lastAttemptAt: nowIso(),
      attemptCount: sql`${outboxOperations.attemptCount} + 1`,
    })
    .where(eq(outboxOperations.id, id))
    .run();
};

export const markRetry = (
  db: DbLike,
  id: number,
  args: {
    nextAttemptAt: string | null;
    errorCategory: string;
    errorMessage: string;
    /** Auth pauses don't consume an attempt. */
    countAttempt: boolean;
  },
): void => {
  db.update(outboxOperations)
    .set({
      status: "pending",
      nextAttemptAt: args.nextAttemptAt,
      lastErrorCategory: args.errorCategory,
      lastErrorMessage: args.errorMessage,
      ...(args.countAttempt
        ? {}
        : { attemptCount: sql`${outboxOperations.attemptCount} - 1` }),
    })
    .where(eq(outboxOperations.id, id))
    .run();
};

export const markTerminal = (
  db: DbLike,
  id: number,
  status: "failed" | "needs_review",
  error: { category: string; message: string },
): void => {
  db.update(outboxOperations)
    .set({
      status,
      lastErrorCategory: error.category,
      lastErrorMessage: error.message,
    })
    .where(eq(outboxOperations.id, id))
    .run();
};

export const deleteOperation = (db: DbLike, id: number): void => {
  db.delete(outboxOperations).where(eq(outboxOperations.id, id)).run();
};

/** Stamps the acknowledged server id on every remaining op for the entity. */
export const retargetEntity = (
  db: DbLike,
  entityLocalId: string,
  serverId: string,
): void => {
  db.update(outboxOperations)
    .set({ entityServerId: serverId })
    .where(eq(outboxOperations.entityLocalId, entityLocalId))
    .run();
};

/** Clears every scheduled backoff, so an explicit user retry starts now. */
export const clearBackoffs = (db: DbLike): void => {
  db.update(outboxOperations)
    .set({ nextAttemptAt: null })
    .where(eq(outboxOperations.status, "pending"))
    .run();
};

/**
 * Clears only the waits a reconnect actually resolves. A `rateLimited` or
 * `serverFailure` backoff is the server asking for time, and a Wi-Fi/cellular
 * handover is not the server changing its mind — collapsing those would turn
 * every flap into a retry burst against a server already pushing back.
 */
export const clearConnectivityBackoffs = (db: DbLike): void => {
  db.update(outboxOperations)
    .set({ nextAttemptAt: null })
    .where(
      and(
        eq(outboxOperations.status, "pending"),
        inArray(outboxOperations.lastErrorCategory, [
          ...CONNECTIVITY_CATEGORIES,
        ]),
      ),
    )
    .run();
};

/** Flips a failed/needs_review operation back to pending (manual retry). */
export const requeueOperation = (db: DbLike, id: number): void => {
  db.update(outboxOperations)
    .set({ status: "pending", nextAttemptAt: null })
    .where(
      and(
        eq(outboxOperations.id, id),
        inArray(outboxOperations.status, ["failed", "needs_review"]),
      ),
    )
    .run();
};

export type OutboxCounts = {
  pending: number;
  failed: number;
  needsReview: number;
};

export const countOutbox = (
  db: DbLike,
  scope?: {
    accountId?: string;
    workspaceId?: string;
    eventId?: string | null;
  },
): OutboxCounts => {
  const filters = [
    ...(scope?.accountId
      ? [eq(outboxOperations.accountId, scope.accountId)]
      : []),
    ...(scope?.workspaceId
      ? [eq(outboxOperations.workspaceId, scope.workspaceId)]
      : []),
    ...(scope?.eventId ? [eq(outboxOperations.eventId, scope.eventId)] : []),
  ];
  const rows = db
    .select({
      status: outboxOperations.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(outboxOperations)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .groupBy(outboxOperations.status)
    .all();

  const byStatus = new Map(rows.map((row) => [row.status, row.count]));
  return {
    pending: (byStatus.get("pending") ?? 0) + (byStatus.get("inflight") ?? 0),
    failed: byStatus.get("failed") ?? 0,
    needsReview: byStatus.get("needs_review") ?? 0,
  };
};

/** A create with an unknown outcome must be replayed before event pull merges. */
export const hasActiveAttendeeCreate = (
  db: DbLike,
  scope: { accountId: string; workspaceId: string; eventId: string },
): boolean =>
  db
    .select({ id: outboxOperations.id })
    .from(outboxOperations)
    .where(
      and(
        eq(outboxOperations.accountId, scope.accountId),
        eq(outboxOperations.workspaceId, scope.workspaceId),
        eq(outboxOperations.eventId, scope.eventId),
        eq(outboxOperations.type, "ATTENDEE_CREATE"),
        inArray(outboxOperations.status, ["pending", "inflight"]),
      ),
    )
    .limit(1)
    .all().length > 0;

/** Recovery after a crash: an op stuck inflight from a dead process is retryable. */
export const resetStuckInflight = (
  db: DbLike,
  scope: { accountId: string; workspaceId: string; eventId: string | null },
): void => {
  db.update(outboxOperations)
    .set({ status: "pending" })
    .where(
      and(
        eq(outboxOperations.accountId, scope.accountId),
        eq(outboxOperations.workspaceId, scope.workspaceId),
        ...(scope.eventId === null
          ? []
          : [eq(outboxOperations.eventId, scope.eventId)]),
        eq(outboxOperations.status, "inflight"),
      ),
    )
    .run();
};
