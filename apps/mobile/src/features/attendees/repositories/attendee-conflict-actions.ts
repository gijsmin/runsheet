import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import {
  attendeeCustomFieldValues,
  attendees,
  checkIns,
  outboxOperations,
} from "@/db/schema";
import {
  clearConflictFlag,
  markConflictResolved,
  type SyncConflictRow,
} from "@/sync/conflict-repository";
import {
  deleteOperation,
  listOperationsForEntity,
  requeueOperation,
} from "@/sync/outbox-repository";
import type {
  AttendeeUpdatePayload,
  BaselineSnapshot,
  OutboxRow,
} from "@/sync/outbox-types";
import { parseBaseline, parsePayload } from "@/sync/outbox-types";
import { recomputeSyncStatusInTx } from "./attendee-write-repository";

type ServerSnapshot = Partial<{
  name: string;
  email: string | null;
  guestlistId: string;
  eventDateIds: readonly string[];
  customFieldValues: readonly { customFieldId: string; value: unknown }[];
  deletedAt: string;
}>;

/**
 * Keep local: the queued edit stays authoritative. Its baseline rebases onto
 * the server's current version (fresh expectedVersion) and the operation
 * requeues for dispatch.
 */
export const resolveConflictKeepLocal = (
  db: AppDb,
  conflict: SyncConflictRow,
): void => {
  db.transaction((tx) => {
    const rows = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, conflict.entityLocalId))
      .all();
    const row = rows[0];
    if (!row) return;

    const operations = listOperationsForEntity(tx, conflict.entityLocalId);
    const updateOp = operations.find((op) => op.type === "ATTENDEE_UPDATE");
    if (updateOp) {
      const baseline = parseBaseline(updateOp);
      tx.update(outboxOperations)
        .set({
          baselineJson: JSON.stringify({
            baseVersion: row.serverVersion,
            fields: baseline?.fields ?? {},
          } satisfies BaselineSnapshot),
        })
        .where(eq(outboxOperations.id, updateOp.id))
        .run();
      requeueOperation(tx, updateOp.id);
    }
    markConflictResolved(tx, conflict.id, "kept_local");
    tx.update(attendees)
      .set({ deletedRemotely: 0 })
      .where(eq(attendees.id, conflict.entityLocalId))
      .run();
    recomputeSyncStatusInTx(tx, conflict.entityLocalId);
  });
};

/**
 * Use server: the server snapshot lands on the row and the queued edits that
 * caused the conflict are dropped. A remote deletion removes the row.
 */
export const resolveConflictTakeServer = (
  db: AppDb,
  conflict: SyncConflictRow,
): void => {
  db.transaction((tx) => {
    const snapshot = JSON.parse(conflict.serverSnapshotJson) as ServerSnapshot;
    const operations = listOperationsForEntity(tx, conflict.entityLocalId);
    for (const op of operations) {
      if (op.type === "ATTENDEE_UPDATE" || op.type === "ATTENDEE_CREATE") {
        deleteOperation(tx, op.id);
      }
    }
    markConflictResolved(tx, conflict.id, "took_server");

    if (snapshot.deletedAt !== undefined) {
      tx.delete(attendeeCustomFieldValues)
        .where(eq(attendeeCustomFieldValues.attendeeId, conflict.entityLocalId))
        .run();
      tx.delete(checkIns)
        .where(eq(checkIns.attendeeId, conflict.entityLocalId))
        .run();
      tx.delete(attendees)
        .where(eq(attendees.id, conflict.entityLocalId))
        .run();
      return;
    }

    tx.update(attendees)
      .set({
        ...(snapshot.name !== undefined ? { name: snapshot.name } : {}),
        ...(snapshot.email !== undefined ? { email: snapshot.email } : {}),
        ...(snapshot.guestlistId !== undefined
          ? { guestlistId: snapshot.guestlistId }
          : {}),
        ...(snapshot.eventDateIds !== undefined
          ? { eventDateIdsJson: JSON.stringify(snapshot.eventDateIds) }
          : {}),
        deletedRemotely: 0,
      })
      .where(eq(attendees.id, conflict.entityLocalId))
      .run();
    if (snapshot.customFieldValues !== undefined) {
      for (const value of snapshot.customFieldValues) {
        tx.update(attendeeCustomFieldValues)
          .set({
            valueJson:
              value.value === null ? null : JSON.stringify(value.value),
          })
          .where(
            eq(attendeeCustomFieldValues.attendeeId, conflict.entityLocalId),
          )
          .run();
      }
    }
    recomputeSyncStatusInTx(tx, conflict.entityLocalId);
  });
};

/**
 * Discards a terminally-failed operation and rolls the local row back:
 * CREATE removes the offline row entirely, UPDATE restores the baseline
 * fields, CHECK_IN removes the local pending row, UNDO simply drops the op
 * (the next pull restores the server's check-in state).
 */
export const discardFailedOperation = (
  db: AppDb,
  operation: OutboxRow,
): void => {
  db.transaction((tx) => {
    deleteOperation(tx, operation.id);

    switch (operation.type) {
      case "ATTENDEE_CREATE": {
        tx.delete(attendeeCustomFieldValues)
          .where(
            eq(attendeeCustomFieldValues.attendeeId, operation.entityLocalId),
          )
          .run();
        tx.delete(checkIns)
          .where(eq(checkIns.attendeeId, operation.entityLocalId))
          .run();
        tx.delete(attendees)
          .where(eq(attendees.id, operation.entityLocalId))
          .run();
        return;
      }
      case "ATTENDEE_UPDATE": {
        const baseline = parseBaseline(operation);
        const fields = (baseline?.fields ?? {}) as AttendeeUpdatePayload;
        tx.update(attendees)
          .set({
            ...(fields.name !== undefined ? { name: fields.name } : {}),
            ...(fields.email !== undefined ? { email: fields.email } : {}),
            ...(fields.guestlistId !== undefined
              ? { guestlistId: fields.guestlistId }
              : {}),
            ...(fields.eventDateIds !== undefined
              ? { eventDateIdsJson: JSON.stringify(fields.eventDateIds) }
              : {}),
          })
          .where(eq(attendees.id, operation.entityLocalId))
          .run();
        break;
      }
      case "CHECK_IN": {
        const payload = parsePayload<{ eventDateId: string | null }>(operation);
        tx.delete(checkIns)
          .where(
            and(
              eq(checkIns.attendeeId, operation.entityLocalId),
              eq(checkIns.eventDateId, payload.eventDateId ?? ""),
            ),
          )
          .run();
        break;
      }
      case "CHECK_IN_UNDO":
        break;
    }
    recomputeSyncStatusInTx(tx, operation.entityLocalId);
    clearConflictFlag(tx, operation.entityLocalId);
  });
};

/** Manual retry of a failed operation. */
export const retryFailedOperation = (db: AppDb, operationId: number): void => {
  db.transaction((tx) => {
    requeueOperation(tx, operationId);
  });
};
