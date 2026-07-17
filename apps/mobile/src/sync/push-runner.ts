import { eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { emitInvalidation } from "@/db/invalidation";
import { isLocalDataOwnedBy } from "@/db/maintenance";
import { attendeeRemarks, attendees, outboxOperations } from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  adoptServerCheckIn,
  applyAckNode,
} from "@/features/attendees/repositories/attendee-ack";
import {
  mergeAttendeeRelations,
  mergeAttendeeRemarks,
} from "@/features/attendees/repositories/attendee-remark-repository";
import { recomputeSyncStatusInTx } from "@/features/attendees/repositories/attendee-write-repository";
import { getEventPermissions } from "@/features/events/repositories/event-repository";
import { canReadItems } from "@/features/items/lib/item-permissions";
import {
  clearItemIntent,
  clearUnitIntent,
  ITEM_OPERATION_TYPES,
  mergeAssignedItems,
} from "@/features/items/repositories/assigned-item-repository";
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
  AttendeeDecisionPayload,
  AttendeeUpdatePayload,
  CheckInPayload,
  ItemAssignPayload,
  ItemUnitsPayload,
  OutboxRow,
  RemarkCreatePayload,
  RemarkUpdatePayload,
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

/**
 * Every mutation returns the attendee, and the response carries `assignedItems`
 * only if we ask. Asking without `item.view` or `item.assign` makes the server
 * throw on the field and fail the entire send, so the answer comes from the
 * event's last-synced permissions.
 */
const dispatch = async (
  db: AppDb,
  transport: PushTransport,
  operation: OutboxRow,
): Promise<SyncAttendeeNode> => {
  const permissions = getEventPermissions(db, operation.eventId);
  const withItems = canReadItems(permissions);

  switch (operation.type) {
    case "ATTENDEE_CREATE":
      return transport.createAttendee({
        eventId: operation.eventId,
        clientOperationId: operation.idempotencyKey,
        input: parsePayload<AttendeeCreatePayload>(operation),
        withItems,
      });
    case "ATTENDEE_UPDATE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.updateAttendee({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        expectedVersion: parseBaseline(operation)?.baseVersion ?? null,
        input: parsePayload<AttendeeUpdatePayload>(operation),
        withItems,
      });
    }
    case "ATTENDEE_RESTORE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.restoreAttendee({
        attendeeServerId: serverId,
        withItems,
      });
    }
    case "ATTENDEE_APPROVE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.approveAttendee({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        includeItems:
          parsePayload<AttendeeDecisionPayload>(operation).includeItems,
        withItems,
      });
    }
    case "ATTENDEE_DECLINE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.declineAttendee({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        includeItems:
          parsePayload<AttendeeDecisionPayload>(operation).includeItems,
        withItems,
      });
    }
    case "CHECK_IN": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.checkIn({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        eventDateId: parsePayload<CheckInPayload>(operation).eventDateId,
        withItems,
      });
    }
    case "CHECK_IN_UNDO": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.undoCheckIn({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        eventDateId: parsePayload<CheckInPayload>(operation).eventDateId,
        withItems,
      });
    }
    case "ITEM_ASSIGN": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.assignItem({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        input: parsePayload<ItemAssignPayload>(operation),
        withItems,
      });
    }
    case "ITEM_REMOVE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return removeUnits(
        transport,
        parsePayload<ItemUnitsPayload>(operation).unitIds,
        withItems,
      );
    }
    case "ITEM_APPROVE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.approveAssignedItems({
        assignedItemIds: parsePayload<ItemUnitsPayload>(operation).unitIds,
        clientOperationId: operation.idempotencyKey,
        withItems,
      });
    }
    case "ITEM_DECLINE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.declineAssignedItems({
        assignedItemIds: parsePayload<ItemUnitsPayload>(operation).unitIds,
        clientOperationId: operation.idempotencyKey,
        withItems,
      });
    }
    case "ITEM_REVOKE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.revokeAssignedItems({
        assignedItemIds: parsePayload<ItemUnitsPayload>(operation).unitIds,
        clientOperationId: operation.idempotencyKey,
        withItems,
      });
    }
    case "ITEM_ISSUE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.issueAssignedItems({
        assignedItemIds: parsePayload<ItemUnitsPayload>(operation).unitIds,
        clientOperationId: operation.idempotencyKey,
        withItems,
      });
    }
    case "ITEM_UNDO_ISSUE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.undoIssueAssignedItems({
        assignedItemIds: parsePayload<ItemUnitsPayload>(operation).unitIds,
        clientOperationId: operation.idempotencyKey,
        withItems,
      });
    }
    case "REMARK_CREATE": {
      const serverId = serverIdFor(db, operation);
      if (!serverId) throw missingServerId(operation);
      return transport.createAttendeeRemark({
        attendeeServerId: serverId,
        clientOperationId: operation.idempotencyKey,
        body: parsePayload<RemarkCreatePayload>(operation).body,
        withItems,
        withRemarks: permissions.includes("attendee.remarks.view"),
      });
    }
    case "REMARK_UPDATE": {
      const payload = parsePayload<RemarkUpdatePayload>(operation);
      return transport.updateAttendeeRemark({
        remarkServerId: payload.remarkServerId,
        clientOperationId: operation.idempotencyKey,
        body: payload.body,
        withItems,
        withRemarks: permissions.includes("attendee.remarks.view"),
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

/**
 * `removeAssignedItem` takes one unit at a time, so a multi-unit removal is a
 * short sequence. A unit the server has already dropped answers NOT_FOUND — on a
 * replay of a partially-applied removal that is the desired end state, not a
 * failure, so it is skipped. If nothing was left to remove, the whole operation
 * is a no-op and the classifier acknowledges it (`notFound` + ITEM_REMOVE).
 */
const removeUnits = async (
  transport: PushTransport,
  unitIds: readonly string[],
  withItems: boolean,
): Promise<SyncAttendeeNode> => {
  let latest: SyncAttendeeNode | null = null;
  for (const assignedItemId of unitIds) {
    try {
      latest = await transport.removeAssignedItem({
        assignedItemId,
        withItems,
      });
    } catch (cause) {
      if (isAppError(cause) && cause.category === "notFound") continue;
      throw cause;
    }
  }
  if (latest) return latest;
  throw new AppError({
    category: "notFound",
    message: "These items were already removed",
  });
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

/** Unit ids still owned by operations queued after the acknowledgement. */
const pendingUnitIds = (operations: readonly OutboxRow[]): Set<string> => {
  const ids = new Set<string>();
  for (const operation of operations) {
    if (
      ITEM_OPERATION_TYPES.has(operation.type) &&
      operation.type !== "ITEM_ASSIGN"
    ) {
      for (const id of parsePayload<ItemUnitsPayload>(operation).unitIds) {
        ids.add(id);
      }
    } else if (
      operation.type === "ATTENDEE_APPROVE" ||
      operation.type === "ATTENDEE_DECLINE"
    ) {
      for (const id of parsePayload<AttendeeDecisionPayload>(operation)
        .markedUnitIds) {
        ids.add(id);
      }
    }
  }
  return ids;
};

const acknowledge = (
  db: AppDb,
  operation: OutboxRow,
  node: SyncAttendeeNode | null,
): void => {
  db.transaction((tx) => {
    deleteOperation(tx, operation.id);
    const remaining = listOperationsForEntity(tx, operation.entityLocalId);
    const laterUnitIds = pendingUnitIds(remaining);

    if (node) {
      applyAckNode(tx, operation.entityLocalId, node, {
        adoptFields: remaining.length === 0,
      });
      if (operation.type === "ATTENDEE_CREATE") {
        retargetEntity(tx, operation.entityLocalId, node.id);
      }
    }
    // Retire this operation's local item intent before adopting the response,
    // or the merge would protect the very rows the server just superseded.
    // Unconditional of `node`: a success-equivalent ack carries none.
    if (ITEM_OPERATION_TYPES.has(operation.type)) {
      if (
        operation.type === "ITEM_ASSIGN" ||
        operation.type === "ITEM_REMOVE"
      ) {
        clearItemIntent(tx, operation);
      } else {
        clearUnitIntent(
          tx,
          parsePayload<ItemUnitsPayload>(operation).unitIds.filter(
            (id) => !laterUnitIds.has(id),
          ),
        );
      }
    }
    if (
      operation.type === "ATTENDEE_APPROVE" ||
      operation.type === "ATTENDEE_DECLINE"
    ) {
      // Only this decision's own marks — a later-queued ITEM_* operation on the
      // same attendee holds its own intent, which this ack must not release.
      clearUnitIntent(
        tx,
        parsePayload<AttendeeDecisionPayload>(operation).markedUnitIds.filter(
          (id) => !laterUnitIds.has(id),
        ),
      );
    }
    if (operation.type === "REMARK_CREATE") {
      // The placeholder made way for the server's row (in the merged response
      // below); a response without remarks still clears it — the next pull
      // carries the server's copy.
      tx.delete(attendeeRemarks)
        .where(
          eq(
            attendeeRemarks.id,
            parsePayload<RemarkCreatePayload>(operation).remarkLocalId,
          ),
        )
        .run();
    }
    if (operation.type === "REMARK_UPDATE") {
      tx.update(attendeeRemarks)
        .set({ pendingOp: null })
        .where(
          eq(
            attendeeRemarks.id,
            parsePayload<RemarkUpdatePayload>(operation).remarkServerId,
          ),
        )
        .run();
    }
    if (node) {
      const scope = {
        workspaceId: operation.workspaceId,
        eventId: operation.eventId,
      };
      const rows = [{ localId: operation.entityLocalId, node }];
      mergeAssignedItems(tx, scope, rows);
      mergeAttendeeRemarks(tx, scope, rows);
      mergeAttendeeRelations(tx, scope, rows);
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
  /** The drain halted with work still queued, and needs another pass after the pull. */
  stoppedEarly: boolean;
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
    return { acked: 0, paused: false, stoppedEarly: false };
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
        return { acked, paused: false, stoppedEarly: false };
      }
      acknowledge(db, operation, node);
      acked += 1;
      updateSyncStatus({ apiReachable: true });
    } catch (cause) {
      if (!isLocalDataOwnedBy(db, scope.accountId)) {
        return { acked, paused: false, stoppedEarly: false };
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
          // "Already checked in" may also include edits from another device, so
          // stop and let the coordinator pull them before a later local edit is
          // sent against a stale baseline. `stoppedEarly` is what gets the rest
          // of the queue moving again once that pull lands.
          refreshOutboxCounts(db, scope);
          return { acked, paused: false, stoppedEarly: true };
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
          return { acked, paused: true, stoppedEarly: false };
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
    return { acked, paused: false, stoppedEarly: false };
  }
  refreshOutboxCounts(db, scope);
  return { acked, paused: false, stoppedEarly: false };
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
