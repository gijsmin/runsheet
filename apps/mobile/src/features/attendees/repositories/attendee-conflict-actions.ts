import { and, eq, inArray } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import {
  assignedItems,
  attendeeCustomFieldValues,
  attendeeRemarks,
  attendees,
  checkIns,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import { localDbFailure } from "@/lib/app-error";
import {
  clearConflictFlag,
  markConflictResolved,
  parseConflictRecord,
  type SyncConflictRow,
} from "@/sync/conflict-repository";
import {
  appendOperation,
  deleteOperation,
  listOperationsForEntity,
  requeueOperation,
} from "@/sync/outbox-repository";
import type {
  AttendeeDecisionPayload,
  AttendeeUpdatePayload,
  BaselineSnapshot,
  CheckInPayload,
  ItemAssignPayload,
  ItemUnitsPayload,
  OutboxRow,
  RemarkCreatePayload,
  RemarkUpdatePayload,
} from "@/sync/outbox-types";
import {
  operationKeyFor,
  parseBaseline,
  parsePayload,
} from "@/sync/outbox-types";
import { buildSearchText } from "./attendee-row-mappers";
import { recomputeSyncStatusInTx } from "./attendee-write-repository";

/**
 * Keep local: the queued edit stays authoritative. Its baseline rebases onto
 * the server's current version (fresh expectedVersion) and the operation
 * requeues for dispatch.
 *
 * For a `__deleted__` conflict the server row must be un-deleted first, so an
 * ATTENDEE_RESTORE is queued and the edit is re-appended BEHIND it — dispatch
 * order is the outbox id order. The restore's ack rebases the edit's
 * baseVersion onto the post-restore version (standard ack behavior), so the
 * replayed edit doesn't version-conflict. Requires `attendee.restore`; the
 * caller gates the action on that permission.
 */
export const resolveConflictKeepLocal = (
  db: AppDb,
  conflict: SyncConflictRow,
  args?: { restoreIdempotencyKey?: string },
): void => {
  const parsedConflict = parseConflictRecord(conflict);
  if (!parsedConflict) {
    throw localDbFailure("Conflict recovery data is corrupt");
  }
  const deletedRemotely = parsedConflict.fields.includes("__deleted__");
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

    if (deletedRemotely) {
      const restoreKey = args?.restoreIdempotencyKey;
      if (!restoreKey) {
        throw localDbFailure(
          "Restoring a removed attendee needs an idempotency key",
        );
      }
      // Earlier restore intents (e.g. a failed attempt) are superseded — a
      // leftover terminal row would block dispatch of the fresh one.
      for (const operation of operations) {
        if (operation.type === "ATTENDEE_RESTORE") {
          deleteOperation(tx, operation.id);
        }
      }
      appendOperation(tx, {
        type: "ATTENDEE_RESTORE",
        accountId: conflict.accountId,
        workspaceId: conflict.workspaceId,
        eventId: conflict.eventId,
        entityLocalId: conflict.entityLocalId,
        entityServerId: row.serverId,
        payload: {},
        baseline: null,
        idempotencyKey: restoreKey,
        operationKey: operationKeyFor(
          "ATTENDEE_RESTORE",
          conflict.entityLocalId,
        ),
      });
      if (updateOp) {
        const baseline = parseBaseline(updateOp);
        const payload = parsePayload<AttendeeUpdatePayload>(updateOp);
        deleteOperation(tx, updateOp.id);
        appendOperation(tx, {
          type: "ATTENDEE_UPDATE",
          accountId: updateOp.accountId,
          workspaceId: updateOp.workspaceId,
          eventId: updateOp.eventId,
          entityLocalId: updateOp.entityLocalId,
          entityServerId: updateOp.entityServerId ?? row.serverId,
          payload,
          baseline: {
            baseVersion: row.serverVersion,
            fields: baseline?.fields ?? {},
          },
          idempotencyKey: updateOp.idempotencyKey,
          operationKey: updateOp.operationKey,
        });
      }
    } else if (updateOp) {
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
  const parsedConflict = parseConflictRecord(conflict);
  if (!parsedConflict) {
    throw localDbFailure("Conflict recovery data is corrupt");
  }
  db.transaction((tx) => {
    const snapshot = parsedConflict.serverSnapshot;
    const conflictFields = new Set(parsedConflict.fields);
    const operations = listOperationsForEntity(tx, conflict.entityLocalId);
    markConflictResolved(tx, conflict.id, "took_server");

    if (snapshot.deleted === true || snapshot.deletedAt !== undefined) {
      tx.delete(attendees)
        .where(eq(attendees.id, conflict.entityLocalId))
        .run();
      return;
    }

    const updateOp = operations.find((op) => op.type === "ATTENDEE_UPDATE");
    if (updateOp) {
      const payload = parsePayload<AttendeeUpdatePayload>(updateOp);
      const baseline = parseBaseline(updateOp);
      const remainingPayload = { ...payload };
      const remainingBaselineFields = { ...(baseline?.fields ?? {}) };
      for (const field of [
        "name",
        "email",
        "guestlistId",
        "eventDateIds",
      ] as const) {
        if (!conflictFields.has(field)) continue;
        delete remainingPayload[field];
        delete remainingBaselineFields[field];
      }
      const customFieldIds = new Set(
        [...conflictFields]
          .filter((field) => field.startsWith("customFieldValues:"))
          .map((field) => field.slice("customFieldValues:".length)),
      );
      if (remainingPayload.customFieldValues) {
        remainingPayload.customFieldValues =
          remainingPayload.customFieldValues.filter(
            (value) => !customFieldIds.has(value.customFieldId),
          );
        if (remainingPayload.customFieldValues.length === 0) {
          delete remainingPayload.customFieldValues;
          delete remainingBaselineFields.customFieldValues;
        } else if (remainingBaselineFields.customFieldValues) {
          const remainingIds = new Set(
            remainingPayload.customFieldValues.map(
              (value) => value.customFieldId,
            ),
          );
          remainingBaselineFields.customFieldValues =
            remainingBaselineFields.customFieldValues.filter((value) =>
              remainingIds.has(value.customFieldId),
            );
        }
      }

      if (Object.keys(remainingPayload).length === 0) {
        deleteOperation(tx, updateOp.id);
      } else {
        const attendeeRows = tx
          .select({ serverVersion: attendees.serverVersion })
          .from(attendees)
          .where(eq(attendees.id, conflict.entityLocalId))
          .all();
        tx.update(outboxOperations)
          .set({
            payloadJson: JSON.stringify(remainingPayload),
            baselineJson: JSON.stringify({
              baseVersion: attendeeRows[0]?.serverVersion ?? null,
              fields: remainingBaselineFields,
            } satisfies BaselineSnapshot),
            status: "pending",
            nextAttemptAt: null,
          })
          .where(eq(outboxOperations.id, updateOp.id))
          .run();
      }
    }

    const attendeeRows = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, conflict.entityLocalId))
      .all();
    const attendee = attendeeRows[0];
    if (!attendee) return;
    const name = snapshot.name ?? attendee.name;
    const email =
      snapshot.email !== undefined ? snapshot.email : attendee.email;
    const guestlistId = snapshot.guestlistId ?? attendee.guestlistId;
    const guestlistRows = tx
      .select({ name: guestlists.name })
      .from(guestlists)
      .where(eq(guestlists.id, guestlistId))
      .all();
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
        searchText: buildSearchText({
          name,
          email,
          displayId: attendee.displayId,
          guestlistName: guestlistRows[0]?.name ?? null,
        }),
      })
      .where(eq(attendees.id, conflict.entityLocalId))
      .run();
    if (snapshot.customFieldValues !== undefined) {
      for (const value of snapshot.customFieldValues) {
        tx.insert(attendeeCustomFieldValues)
          .values({
            attendeeId: conflict.entityLocalId,
            customFieldId: value.customFieldId,
            workspaceId: attendee.workspaceId,
            eventId: attendee.eventId,
            valueJson:
              value.value === null ? null : JSON.stringify(value.value),
          })
          .onConflictDoUpdate({
            target: [
              attendeeCustomFieldValues.attendeeId,
              attendeeCustomFieldValues.customFieldId,
            ],
            set: {
              valueJson:
                value.value === null ? null : JSON.stringify(value.value),
            },
          })
          .run();
      }
    }
    recomputeSyncStatusInTx(tx, conflict.entityLocalId);
  });
};

/**
 * Discards a terminally-failed operation and rolls the local row back:
 * CREATE removes the offline row entirely, UPDATE restores the baseline
 * fields, CHECK_IN removes the local pending row, UNDO restores the undone
 * check-in, decisions restore the pre-decision status (and un-mark their
 * item units), and item operations release their units' intent so the next
 * pull can adopt the server's truth.
 */
export const discardFailedOperation = (
  db: AppDb,
  operation: OutboxRow,
): void => {
  db.transaction((tx) => {
    const attendeeRows = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, operation.entityLocalId))
      .all();
    const attendee = attendeeRows[0];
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
        const restoredRow = {
          ...(fields.name !== undefined ? { name: fields.name } : {}),
          ...(fields.email !== undefined ? { email: fields.email } : {}),
          ...(fields.guestlistId !== undefined
            ? { guestlistId: fields.guestlistId }
            : {}),
          ...(fields.eventDateIds !== undefined
            ? { eventDateIdsJson: JSON.stringify(fields.eventDateIds) }
            : {}),
        };
        if (attendee && Object.keys(restoredRow).length > 0) {
          const name = fields.name ?? attendee.name;
          const email =
            fields.email !== undefined ? fields.email : attendee.email;
          const guestlistId = fields.guestlistId ?? attendee.guestlistId;
          const guestlistRows = tx
            .select({ name: guestlists.name })
            .from(guestlists)
            .where(eq(guestlists.id, guestlistId))
            .all();
          tx.update(attendees)
            .set({
              ...restoredRow,
              searchText: buildSearchText({
                name,
                email,
                displayId: attendee.displayId,
                guestlistName: guestlistRows[0]?.name ?? null,
              }),
            })
            .where(eq(attendees.id, operation.entityLocalId))
            .run();
        }
        if (fields.customFieldValues !== undefined && attendee) {
          tx.delete(attendeeCustomFieldValues)
            .where(
              eq(attendeeCustomFieldValues.attendeeId, operation.entityLocalId),
            )
            .run();
          if (fields.customFieldValues.length > 0) {
            tx.insert(attendeeCustomFieldValues)
              .values(
                fields.customFieldValues.map((value) => ({
                  attendeeId: operation.entityLocalId,
                  customFieldId: value.customFieldId,
                  workspaceId: attendee.workspaceId,
                  eventId: attendee.eventId,
                  valueJson:
                    value.value === null ? null : JSON.stringify(value.value),
                })),
              )
              .run();
          }
        }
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
      case "CHECK_IN_UNDO": {
        const payload = parsePayload<CheckInPayload>(operation);
        if (payload.baselineCheckIn && attendee) {
          tx.insert(checkIns)
            .values({
              ...payload.baselineCheckIn,
              attendeeId: operation.entityLocalId,
              workspaceId: attendee.workspaceId,
              eventId: attendee.eventId,
              eventDateId: payload.eventDateId ?? "",
            })
            .onConflictDoNothing()
            .run();
        }
        break;
      }
      case "ATTENDEE_APPROVE":
      case "ATTENDEE_DECLINE": {
        const payload = parsePayload<AttendeeDecisionPayload>(operation);
        tx.update(attendees)
          .set({ status: payload.previousStatus })
          .where(eq(attendees.id, operation.entityLocalId))
          .run();
        if (payload.markedUnitIds.length > 0) {
          // Marked units were pending before the decision flipped them.
          tx.update(assignedItems)
            .set({ status: "PENDING", pendingOp: null })
            .where(inArray(assignedItems.id, [...payload.markedUnitIds]))
            .run();
        }
        break;
      }
      case "ITEM_ASSIGN": {
        // The placeholder units exist only on this device.
        const payload = parsePayload<ItemAssignPayload>(operation);
        tx.delete(assignedItems)
          .where(inArray(assignedItems.id, [...payload.unitLocalIds]))
          .run();
        break;
      }
      case "ITEM_REMOVE": {
        const payload = parsePayload<ItemUnitsPayload>(operation);
        tx.update(assignedItems)
          .set({ deletedLocally: 0, pendingOp: null })
          .where(inArray(assignedItems.id, [...payload.unitIds]))
          .run();
        break;
      }
      case "REMARK_CREATE": {
        // The composed remark exists only on this device.
        const payload = parsePayload<RemarkCreatePayload>(operation);
        tx.delete(attendeeRemarks)
          .where(eq(attendeeRemarks.id, payload.remarkLocalId))
          .run();
        break;
      }
      case "REMARK_UPDATE": {
        // Release the row; the next pull restores the server's body.
        const payload = parsePayload<RemarkUpdatePayload>(operation);
        tx.update(attendeeRemarks)
          .set({ pendingOp: null })
          .where(eq(attendeeRemarks.id, payload.remarkServerId))
          .run();
        break;
      }
      // Reverting a unit operation restores what its precondition guarantees;
      // where the prior state is ambiguous the flag alone is lifted and the
      // next pull adopts the server's truth (rows without intent are replaced
      // wholesale).
      case "ITEM_APPROVE":
      case "ITEM_DECLINE":
      case "ITEM_REVOKE":
      case "ITEM_ISSUE":
      case "ITEM_UNDO_ISSUE": {
        const payload = parsePayload<ItemUnitsPayload>(operation);
        const revert =
          operation.type === "ITEM_DECLINE"
            ? // Decline only ever applies to pending units.
              { status: "PENDING" as const, pendingOp: null }
            : operation.type === "ITEM_REVOKE"
              ? // Revoke only ever applies to approved (unissued) units.
                { status: "APPROVED" as const, pendingOp: null }
              : operation.type === "ITEM_ISSUE"
                ? // Issue only ever applies to unissued units.
                  { issuedAt: null, pendingOp: null }
                : operation.type === "ITEM_UNDO_ISSUE"
                  ? // The unit was issued; the exact timestamp returns with the pull.
                    { issuedAt: operation.createdAt, pendingOp: null }
                  : // Approve may have reactivated declined/revoked units — ambiguous.
                    { pendingOp: null };
        tx.update(assignedItems)
          .set(revert)
          .where(inArray(assignedItems.id, [...payload.unitIds]))
          .run();
        break;
      }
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
