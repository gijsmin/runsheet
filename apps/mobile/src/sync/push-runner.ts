import { eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { isLocalDataOwnedBy } from "@/db/maintenance";
import { attendees, outboxOperations } from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  adoptServerCheckIn,
  applyAckNode,
} from "@/features/attendees/repositories/attendee-ack";
import { recomputeSyncStatusInTx } from "@/features/attendees/repositories/attendee-write-repository";
import { AppError, fromFetchFailure, isAppError } from "@/lib/app-error";
import { devLog } from "@/lib/dev-log";
import { MAX_DELIVERY_ATTEMPTS, nextAttemptAtIso } from "./backoff";
import { countUnresolvedConflicts } from "./conflict-repository";
import {
  classifyDispatchError,
  isConnectivityCategory,
} from "./error-classification";
import {
  countOutbox,
  deleteOperation,
  listOperationsForEntity,
  markInflight,
  markRetry,
  markTerminal,
  nextDispatchable,
  resetStuckInflight,
  retargetEntity,
} from "./outbox-repository";
import type {
  AttendeeCreatePayload,
  AttendeeUpdatePayload,
  CheckInPayload,
  OutboxRow,
} from "./outbox-types";
import { parseBaseline, parsePayload } from "./outbox-types";
import type { PushTransport } from "./push-transport.types";
import { updateSyncStatus } from "./sync-status-store";

const serverIdFor = (db: AppDb, operation: OutboxRow): string | null => {
  if (operation.entityServerId) return operation.entityServerId;
  const rows = db
    .select({ serverId: attendees.serverId })
    .from(attendees)
    .where(eq(attendees.id, operation.entityLocalId))
    .all();
  return rows[0]?.serverId ?? null;
};

const dispatch = async (
  db: AppDb,
  transport: PushTransport,
  operation: OutboxRow,
): Promise<SyncAttendeeNode> => {
  switch (operation.type) {
    case "ATTENDEE_CREATE":
      return transport.createAttendee({
        eventId: operation.eventId,
        clientOperationId: operation.idempotencyKey,
        input: parsePayload<AttendeeCreatePayload>(operation),
      });
    case "ATTENDEE_UPDATE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.updateAttendee({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        expectedVersion: parseBaseline(operation)?.baseVersion ?? null,
        input: parsePayload<AttendeeUpdatePayload>(operation),
      });
    }
    case "ATTENDEE_RESTORE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.restoreAttendee({ attendeeServerId: serverId });
    }
    case "ATTENDEE_APPROVE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.approveAttendee({ attendeeServerId: serverId });
    }
    case "ATTENDEE_DECLINE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.declineAttendee({ attendeeServerId: serverId });
    }
    case "CHECK_IN": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.checkIn({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        eventDateId: parsePayload<CheckInPayload>(operation).eventDateId,
      });
    }
    case "CHECK_IN_UNDO": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.undoCheckIn({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        eventDateId: parsePayload<CheckInPayload>(operation).eventDateId,
      });
    }
    default:
      // A rollback can leave operation types this build doesn't know. A plain
      // Error would classify as offline/retryable and loop forever — quarantine
      // for explicit review instead, exactly like a corrupt payload.
      throw new AppError({
        category: "localDbFailure",
        code: "CORRUPT_OUTBOX_DATA",
        message: "This change needs a newer version of the app",
        details: {
          reason: "CORRUPT_OUTBOX_DATA",
          operation: (operation as OutboxRow).type,
        },
      });
  }
};

const missingServerId = (operation: OutboxRow): AppError =>
  // FIFO ordering guarantees the create is acked first; reaching this means
  // the invariant broke — surface loudly rather than guessing.
  new AppError({
    category: "localDbFailure",
    code: "CORRUPT_OUTBOX_DATA",
    message: "This change is missing information and needs attention",
    details: { reason: "CORRUPT_OUTBOX_DATA", operation: operation.type },
  });

const dateSentinelOf = (operation: OutboxRow): string =>
  parsePayload<CheckInPayload>(operation).eventDateId ?? "";

const acknowledge = (
  db: AppDb,
  operation: OutboxRow,
  node: SyncAttendeeNode | null,
): void => {
  db.transaction((tx) => {
    deleteOperation(tx, operation.id);
    const remaining = listOperationsForEntity(tx, operation.entityLocalId);

    if (node) {
      applyAckNode(tx, operation.entityLocalId, node, {
        adoptFields: remaining.length === 0,
      });
      if (operation.type === "ATTENDEE_CREATE") {
        retargetEntity(tx, operation.entityLocalId, node.id);
      }
    }
    const acknowledgedVersion = node?.version ?? null;
    const nextUpdate = remaining.find(
      (remainingOperation) => remainingOperation.type === "ATTENDEE_UPDATE",
    );
    if (acknowledgedVersion !== null && nextUpdate) {
      const baseline = parseBaseline(nextUpdate);
      if (baseline) {
        tx.update(outboxOperations)
          .set({
            baselineJson: JSON.stringify({
              ...baseline,
              baseVersion: acknowledgedVersion,
            }),
          })
          .where(eq(outboxOperations.id, nextUpdate.id))
          .run();
      }
    }
    if (operation.type === "CHECK_IN") {
      adoptServerCheckIn(
        tx,
        operation.entityLocalId,
        dateSentinelOf(operation),
        node,
      );
    }
    recomputeSyncStatusInTx(tx, operation.entityLocalId);
  });
  emitInvalidation(`attendees:${operation.eventId}`, "outbox");
};

/** Retires an operation from the queue and surfaces it for the user to resolve. */
const failTerminally = (
  db: AppDb,
  operation: OutboxRow,
  status: "failed" | "needs_review",
  error: { category: string; message: string },
): void => {
  db.transaction((tx) => {
    markTerminal(tx, operation.id, status, error);
    recomputeSyncStatusInTx(tx, operation.entityLocalId);
  });
  emitInvalidation(`attendees:${operation.eventId}`, "outbox");
};

export type PushSummary = {
  acked: number;
  paused: boolean;
};

export type PushScope = {
  accountId: string;
  workspaceId: string;
  eventId: string | null;
};

/**
 * Drains the outbox strictly FIFO per entity. Never called while offline
 * (the coordinator gates on connectivity). Stops on auth failure (queue
 * pauses until the session recovers) and when nothing is due.
 */
export const runPush = async (
  db: AppDb,
  transport: PushTransport,
  scope: PushScope,
): Promise<PushSummary> => {
  if (!isLocalDataOwnedBy(db, scope.accountId)) {
    return { acked: 0, paused: false };
  }
  // Operations stuck inflight from a killed process are safe to resend —
  // clientOperationId makes the replay idempotent.
  resetStuckInflight(db, scope);
  updateSyncStatus({ authPaused: false });

  let acked = 0;
  for (;;) {
    const operation = nextDispatchable(db, new Date().toISOString(), scope);
    if (!operation) break;

    markInflight(db, operation.id);
    try {
      const node = await dispatch(db, transport, operation);
      if (!isLocalDataOwnedBy(db, scope.accountId)) {
        return { acked, paused: false };
      }
      acknowledge(db, operation, node);
      acked += 1;
      updateSyncStatus({ apiReachable: true });
    } catch (cause) {
      if (!isLocalDataOwnedBy(db, scope.accountId)) {
        return { acked, paused: false };
      }
      const appError = isAppError(cause) ? cause : fromFetchFailure(cause);
      const outcome = classifyDispatchError(
        appError.category,
        operation.type,
        appError.details?.reason,
      );
      devLog("push.dispatch_failed", {
        operation: operation.type,
        category: appError.category,
        outcome,
      });

      // The server answered — even with a rejection — for every outcome but
      // `retryable`. A retryable send means we currently can't deliver at all,
      // which is exactly what turns unsent changes orange.
      updateSyncStatus({ apiReachable: outcome !== "retryable" });

      const error = {
        category: appError.category,
        message: appError.message,
      };

      switch (outcome) {
        case "success_equivalent":
          acknowledge(db, operation, null);
          acked += 1;
          // "Already checked in" may also include edits from another device.
          // Pull and merge those fields before a later local edit can be sent.
          refreshOutboxCounts(db, scope);
          return { acked, paused: false };
        case "retryable": {
          // `markInflight` already counted this attempt.
          const attempts = operation.attemptCount + 1;
          if (
            !isConnectivityCategory(appError.category) &&
            attempts >= MAX_DELIVERY_ATTEMPTS
          ) {
            failTerminally(db, operation, "failed", error);
            break;
          }
          markRetry(db, operation.id, {
            nextAttemptAt: nextAttemptAtIso(operation.attemptCount, new Date()),
            errorCategory: appError.category,
            errorMessage: appError.message,
            countAttempt: true,
          });
          break;
        }
        case "auth":
          markRetry(db, operation.id, {
            nextAttemptAt: null,
            errorCategory: appError.category,
            errorMessage: appError.message,
            countAttempt: false,
          });
          updateSyncStatus({ authPaused: true });
          refreshOutboxCounts(db, scope);
          return { acked, paused: true };
        case "conflict":
        case "permanent":
          failTerminally(db, operation, "failed", error);
          break;
        case "needs_review":
          failTerminally(db, operation, "needs_review", error);
          break;
      }

      if (outcome === "retryable") {
        // The network just failed this send; later ops would fail the same way.
        break;
      }
    }
  }

  if (!isLocalDataOwnedBy(db, scope.accountId)) {
    return { acked, paused: false };
  }
  refreshOutboxCounts(db, scope);
  return { acked, paused: false };
};

/** Keeps the status store's queue and conflict counters current. */
export const refreshOutboxCounts = (db: AppDb, scope?: PushScope): void => {
  const counts = countOutbox(db, scope);
  updateSyncStatus({
    pendingCount: counts.pending,
    failedCount: counts.failed + counts.needsReview,
    conflictCount: countUnresolvedConflicts(
      db,
      scope ? { workspaceId: scope.workspaceId } : undefined,
    ),
  });
};
