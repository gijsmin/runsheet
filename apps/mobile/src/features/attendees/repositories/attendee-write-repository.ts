import { and, eq, inArray, isNull } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import {
  assignedItems,
  attendeeCustomFieldValues,
  attendees,
  checkIns,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import {
  appendOperation,
  deleteOperation,
  listOperationsForEntity,
} from "@/sync/outbox-repository";
import type {
  AttendeeCreatePayload,
  AttendeeDecisionPayload,
  AttendeeUpdatePayload,
  BaselineSnapshot,
} from "@/sync/outbox-types";
import {
  operationKeyFor,
  parseBaseline,
  parsePayload,
} from "@/sync/outbox-types";
import { buildSearchText } from "./attendee-row-mappers";

const nowIso = () => new Date().toISOString();

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

const guestlistNameOf = (tx: Tx, guestlistId: string): string | null => {
  const rows = tx
    .select({ name: guestlists.name })
    .from(guestlists)
    .where(eq(guestlists.id, guestlistId))
    .all();
  return rows[0]?.name ?? null;
};

const setSyncStatus = (
  tx: Tx,
  localId: string,
  syncStatus: "pending" | "synced" | "failed" | "conflict",
): void => {
  tx.update(attendees)
    .set({ syncStatus, localUpdatedAt: nowIso() })
    .where(eq(attendees.id, localId))
    .run();
};

/**
 * Offline-capable creation: attendee row + custom field values + a durable
 * ATTENDEE_CREATE outbox operation, one transaction. The caller supplies the
 * generated local id and idempotency key so this stays pure and testable.
 */
export const createAttendeeLocal = (
  db: AppDb,
  args: {
    localId: string;
    idempotencyKey: string;
    accountId: string;
    workspaceId: string;
    eventId: string;
    input: AttendeeCreatePayload;
  },
): void => {
  db.transaction((tx) => {
    const guestlistName = guestlistNameOf(tx, args.input.guestlistId);
    tx.insert(attendees)
      .values({
        id: args.localId,
        serverId: null,
        accountId: args.accountId,
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        guestlistId: args.input.guestlistId,
        displayNumber: null,
        displayId: null,
        name: args.input.name,
        email: args.input.email ?? null,
        // Server defaults internal creations to approved.
        status: "APPROVED",
        source: "INTERNAL",
        eventDateIdsJson: JSON.stringify(args.input.eventDateIds),
        searchText: buildSearchText({
          name: args.input.name,
          email: args.input.email ?? null,
          displayId: null,
          guestlistName,
        }),
        syncStatus: "pending",
        localUpdatedAt: nowIso(),
      })
      .run();

    for (const value of args.input.customFieldValues) {
      tx.insert(attendeeCustomFieldValues)
        .values({
          attendeeId: args.localId,
          customFieldId: value.customFieldId,
          workspaceId: args.workspaceId,
          eventId: args.eventId,
          valueJson: value.value === null ? null : JSON.stringify(value.value),
        })
        .run();
    }

    appendOperation(tx, {
      type: "ATTENDEE_CREATE",
      accountId: args.accountId,
      workspaceId: args.workspaceId,
      eventId: args.eventId,
      entityLocalId: args.localId,
      entityServerId: null,
      payload: args.input,
      baseline: null,
      idempotencyKey: args.idempotencyKey,
      operationKey: operationKeyFor("ATTENDEE_CREATE", args.localId),
    });
  });
};

const UPDATABLE_FIELDS = [
  "name",
  "email",
  "guestlistId",
  "eventDateIds",
  "customFieldValues",
] as const;

const baselineFieldsFor = (
  tx: Tx,
  row: typeof attendees.$inferSelect,
  patch: AttendeeUpdatePayload,
): Partial<AttendeeUpdatePayload> => {
  const fields: Partial<AttendeeUpdatePayload> = {};
  if (patch.name !== undefined) fields.name = row.name;
  if (patch.email !== undefined) fields.email = row.email;
  if (patch.guestlistId !== undefined) fields.guestlistId = row.guestlistId;
  if (patch.eventDateIds !== undefined) {
    fields.eventDateIds = JSON.parse(row.eventDateIdsJson) as string[];
  }
  if (patch.customFieldValues !== undefined) {
    const valueRows = tx
      .select()
      .from(attendeeCustomFieldValues)
      .where(eq(attendeeCustomFieldValues.attendeeId, row.id))
      .all();
    fields.customFieldValues = valueRows.map((valueRow) => ({
      customFieldId: valueRow.customFieldId,
      value:
        valueRow.valueJson === null ? null : JSON.parse(valueRow.valueJson),
    }));
  }
  return fields;
};

const applyPatchToRow = (
  tx: Tx,
  row: typeof attendees.$inferSelect,
  patch: AttendeeUpdatePayload,
): void => {
  const guestlistId = patch.guestlistId ?? row.guestlistId;
  const name = patch.name ?? row.name;
  const email = patch.email !== undefined ? patch.email : row.email;
  tx.update(attendees)
    .set({
      name,
      email,
      guestlistId,
      ...(patch.eventDateIds !== undefined
        ? { eventDateIdsJson: JSON.stringify(patch.eventDateIds) }
        : {}),
      searchText: buildSearchText({
        name,
        email,
        displayId: row.displayId,
        guestlistName: guestlistNameOf(tx, guestlistId),
      }),
      syncStatus: "pending",
      localUpdatedAt: nowIso(),
    })
    .where(eq(attendees.id, row.id))
    .run();

  if (patch.customFieldValues !== undefined) {
    for (const value of patch.customFieldValues) {
      tx.insert(attendeeCustomFieldValues)
        .values({
          attendeeId: row.id,
          customFieldId: value.customFieldId,
          workspaceId: row.workspaceId,
          eventId: row.eventId,
          valueJson: value.value === null ? null : JSON.stringify(value.value),
        })
        .onConflictDoUpdate({
          target: [
            attendeeCustomFieldValues.attendeeId,
            attendeeCustomFieldValues.customFieldId,
          ],
          set: {
            valueJson: sqlValue(value.value),
          },
        })
        .run();
    }
  }
};

const sqlValue = (value: unknown): string | null =>
  value === null ? null : JSON.stringify(value);

export type UpdateAttendeeLocalResult = "queued" | "coalesced" | "not-found";

/**
 * Offline-capable edit: applies the patch locally and queues/coalesces the
 * matching outbox operation in one transaction.
 * - Proven-unattempted CREATE → the patch merges into the create payload.
 * - Proven-unattempted UPDATE → payloads merge; baselines keep the ORIGINAL
 *   pre-edit values for already-touched fields; the idempotency key rotates
 *   because the payload changed.
 * - Attempted envelopes stay immutable; later edits queue behind them.
 */
export const updateAttendeeLocal = (
  db: AppDb,
  args: {
    localId: string;
    patch: AttendeeUpdatePayload;
    newIdempotencyKey: string;
  },
): UpdateAttendeeLocalResult => {
  return db.transaction((tx) => {
    const rows = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, args.localId))
      .all();
    const row = rows[0];
    if (!row) return "not-found";

    const operations = listOperationsForEntity(tx, args.localId);
    const unattemptedCreate = operations.find(
      (op) =>
        op.type === "ATTENDEE_CREATE" &&
        op.status === "pending" &&
        op.attemptCount === 0 &&
        op.lastAttemptAt === null,
    );
    const unattemptedUpdate = [...operations]
      .reverse()
      .find(
        (op) =>
          op.type === "ATTENDEE_UPDATE" &&
          op.status === "pending" &&
          op.attemptCount === 0 &&
          op.lastAttemptAt === null,
      );
    const hasActiveUpdate = operations.some(
      (op) =>
        op.type === "ATTENDEE_UPDATE" &&
        (op.status === "pending" || op.status === "inflight"),
    );

    // Baseline must be captured BEFORE the local row changes.
    const freshBaseline: BaselineSnapshot = {
      baseVersion: row.serverVersion,
      fields: baselineFieldsFor(tx, row, args.patch),
    };

    applyPatchToRow(tx, row, args.patch);

    if (unattemptedCreate) {
      const payload = parsePayload<AttendeeCreatePayload>(unattemptedCreate);
      const merged: AttendeeCreatePayload = {
        guestlistId: args.patch.guestlistId ?? payload.guestlistId,
        name: args.patch.name ?? payload.name,
        ...(args.patch.email !== undefined
          ? args.patch.email === null
            ? {}
            : { email: args.patch.email }
          : payload.email !== undefined
            ? { email: payload.email }
            : {}),
        eventDateIds: args.patch.eventDateIds ?? payload.eventDateIds,
        customFieldValues: mergeCustomFieldValues(
          payload.customFieldValues,
          args.patch.customFieldValues,
        ),
      };
      tx.update(outboxOperations)
        .set({
          payloadJson: JSON.stringify(merged),
          idempotencyKey: args.newIdempotencyKey,
        })
        .where(eq(outboxOperations.id, unattemptedCreate.id))
        .run();
      return "coalesced";
    }

    if (unattemptedUpdate) {
      const payload = parsePayload<AttendeeUpdatePayload>(unattemptedUpdate);
      const existingBaseline = parseBaseline(unattemptedUpdate);
      const mergedBaselineFields: Partial<AttendeeUpdatePayload> = {
        ...freshBaseline.fields,
      };
      // Fields the earlier edit already touched keep their ORIGINAL baseline.
      for (const field of UPDATABLE_FIELDS) {
        if (
          existingBaseline &&
          field in existingBaseline.fields &&
          payload[field] !== undefined
        ) {
          (mergedBaselineFields as Record<string, unknown>)[field] =
            existingBaseline.fields[field];
        }
      }
      tx.update(outboxOperations)
        .set({
          payloadJson: JSON.stringify({
            ...payload,
            ...args.patch,
            ...(payload.customFieldValues !== undefined ||
            args.patch.customFieldValues !== undefined
              ? {
                  customFieldValues: mergeCustomFieldValues(
                    payload.customFieldValues ?? [],
                    args.patch.customFieldValues,
                  ),
                }
              : {}),
          }),
          baselineJson: JSON.stringify({
            baseVersion: existingBaseline?.baseVersion ?? row.serverVersion,
            fields: mergedBaselineFields,
          } satisfies BaselineSnapshot),
          idempotencyKey: args.newIdempotencyKey,
        })
        .where(eq(outboxOperations.id, unattemptedUpdate.id))
        .run();
      return "coalesced";
    }

    appendOperation(tx, {
      type: "ATTENDEE_UPDATE",
      accountId: row.accountId,
      workspaceId: row.workspaceId,
      eventId: row.eventId,
      entityLocalId: row.id,
      entityServerId: row.serverId,
      payload: args.patch,
      baseline: freshBaseline,
      idempotencyKey: args.newIdempotencyKey,
      operationKey: hasActiveUpdate
        ? `${operationKeyFor("ATTENDEE_UPDATE", row.id)}:${args.newIdempotencyKey}`
        : operationKeyFor("ATTENDEE_UPDATE", row.id),
    });
    return "queued";
  });
};

const mergeCustomFieldValues = (
  existing: readonly { customFieldId: string; value: unknown }[],
  incoming: readonly { customFieldId: string; value: unknown }[] | undefined,
): { customFieldId: string; value: unknown }[] => {
  if (!incoming) return [...existing];
  const byId = new Map(existing.map((value) => [value.customFieldId, value]));
  for (const value of incoming) byId.set(value.customFieldId, value);
  return [...byId.values()];
};

export type CheckInLocalResult = "applied" | "already-checked-in" | "not-found";

/** Immediate local check-in + durable CHECK_IN operation, one transaction. */
export const checkInLocal = (
  db: AppDb,
  args: {
    localId: string;
    eventDateId: string | null;
    checkInLocalId: string;
    idempotencyKey: string;
    checkedInByName: string | null;
  },
): CheckInLocalResult => {
  return db.transaction((tx) => {
    const rows = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, args.localId))
      .all();
    const row = rows[0];
    if (!row) return "not-found";

    const sentinel = args.eventDateId ?? "";
    const existing = tx
      .select({ id: checkIns.id })
      .from(checkIns)
      .where(
        and(
          eq(checkIns.attendeeId, args.localId),
          eq(checkIns.eventDateId, sentinel),
        ),
      )
      .all();
    if (existing.length > 0) return "already-checked-in";

    tx.insert(checkIns)
      .values({
        id: args.checkInLocalId,
        attendeeId: args.localId,
        workspaceId: row.workspaceId,
        eventId: row.eventId,
        eventDateId: sentinel,
        checkedInAt: nowIso(),
        checkedInByName: args.checkedInByName,
        pending: 1,
      })
      .run();

    appendOperation(tx, {
      type: "CHECK_IN",
      accountId: row.accountId,
      workspaceId: row.workspaceId,
      eventId: row.eventId,
      entityLocalId: row.id,
      entityServerId: row.serverId,
      payload: { eventDateId: args.eventDateId },
      baseline: null,
      idempotencyKey: args.idempotencyKey,
      operationKey: operationKeyFor("CHECK_IN", row.id, sentinel),
    });
    setSyncStatus(tx, row.id, "pending");
    return "applied";
  });
};

export type UndoCheckInLocalResult =
  | "cancelled-unsent"
  | "queued"
  | "not-checked-in"
  | "not-found";

/**
 * Undo: cancels a never-sent local check-in entirely (no network round trip),
 * otherwise removes the active row and queues a CHECK_IN_UNDO targeting the
 * specific event date — never a blind toggle.
 */
export const undoCheckInLocal = (
  db: AppDb,
  args: { localId: string; eventDateId: string | null; idempotencyKey: string },
): UndoCheckInLocalResult => {
  return db.transaction((tx) => {
    const rows = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, args.localId))
      .all();
    const row = rows[0];
    if (!row) return "not-found";

    const sentinel = args.eventDateId ?? "";
    const existing = tx
      .select()
      .from(checkIns)
      .where(
        and(
          eq(checkIns.attendeeId, args.localId),
          eq(checkIns.eventDateId, sentinel),
        ),
      )
      .all();
    const activeRow = existing[0];
    if (!activeRow) return "not-checked-in";

    const operations = listOperationsForEntity(tx, args.localId);
    const unsentCheckIn = operations.find(
      (op) =>
        op.type === "CHECK_IN" &&
        op.status === "pending" &&
        op.attemptCount === 0 &&
        op.lastAttemptAt === null &&
        op.operationKey === operationKeyFor("CHECK_IN", args.localId, sentinel),
    );

    tx.delete(checkIns).where(eq(checkIns.id, activeRow.id)).run();

    if (unsentCheckIn) {
      deleteOperation(tx, unsentCheckIn.id);
      recomputeSyncStatusInTx(tx, args.localId);
      return "cancelled-unsent";
    }

    appendOperation(tx, {
      type: "CHECK_IN_UNDO",
      accountId: row.accountId,
      workspaceId: row.workspaceId,
      eventId: row.eventId,
      entityLocalId: row.id,
      entityServerId: row.serverId,
      payload: {
        eventDateId: args.eventDateId,
        baselineCheckIn: {
          id: activeRow.id,
          checkedInAt: activeRow.checkedInAt,
          checkedInByName: activeRow.checkedInByName,
          pending: activeRow.pending,
        },
      },
      baseline: null,
      idempotencyKey: args.idempotencyKey,
      operationKey: operationKeyFor("CHECK_IN_UNDO", row.id, sentinel),
    });
    setSyncStatus(tx, row.id, "pending");
    return "queued";
  });
};

export type AttendeeDecision = "approve" | "decline";

export type SetStatusResult = "applied" | "no-change" | "not-found";

/**
 * Optimistic floor approval: flips the local status and queues an idempotent
 * ATTENDEE_APPROVE/DECLINE. A still-pending opposite decision is superseded so
 * the queue never carries a contradiction.
 *
 * With `includeItems` the decision also covers the attendee's pending item
 * units, exactly like the dashboard's combined decision: their status flips
 * optimistically and the server resolves them in the same transaction. Units
 * already owned by another operation (an unacked assign, an in-flight item
 * review) are left alone — the server's cascade still resolves them and the
 * pull brings the result. Approved and issued units are never touched.
 */
export const setAttendeeStatusLocal = (
  db: AppDb,
  args: {
    localId: string;
    decision: AttendeeDecision;
    includeItems: boolean;
    idempotencyKey: string;
  },
): SetStatusResult => {
  return db.transaction((tx) => {
    const row = tx
      .select()
      .from(attendees)
      .where(eq(attendees.id, args.localId))
      .all()[0];
    if (!row) return "not-found";

    const target = args.decision === "approve" ? "APPROVED" : "DECLINED";
    const type =
      args.decision === "approve" ? "ATTENDEE_APPROVE" : "ATTENDEE_DECLINE";
    if (row.status === target) return "no-change";

    // Supersede a still-pending opposite decision, and un-mark the units it
    // flipped — they were pending before it, so pending they become again,
    // ready for this decision's own marking pass.
    let previousStatus =
      row.status as AttendeeDecisionPayload["previousStatus"];
    for (const operation of listOperationsForEntity(tx, args.localId)) {
      if (
        (operation.type === "ATTENDEE_APPROVE" ||
          operation.type === "ATTENDEE_DECLINE") &&
        operation.status === "pending" &&
        operation.attemptCount === 0 &&
        operation.lastAttemptAt === null
      ) {
        const superseded = parsePayload<AttendeeDecisionPayload>(operation);
        previousStatus = superseded.previousStatus;
        if (superseded.markedUnitIds.length > 0) {
          tx.update(assignedItems)
            .set({ status: "PENDING", pendingOp: null })
            .where(inArray(assignedItems.id, [...superseded.markedUnitIds]))
            .run();
        }
        deleteOperation(tx, operation.id);
      }
    }

    let markedUnitIds: string[] = [];
    if (args.includeItems) {
      markedUnitIds = tx
        .select({ id: assignedItems.id })
        .from(assignedItems)
        .where(
          and(
            eq(assignedItems.attendeeId, row.id),
            eq(assignedItems.status, "PENDING"),
            eq(assignedItems.deletedLocally, 0),
            isNull(assignedItems.pendingOp),
          ),
        )
        .all()
        .map((unit) => unit.id);
      if (markedUnitIds.length > 0) {
        tx.update(assignedItems)
          .set({
            status: target,
            pendingOp: args.decision,
          })
          .where(inArray(assignedItems.id, markedUnitIds))
          .run();
      }
    }

    tx.update(attendees)
      .set({ status: target })
      .where(eq(attendees.id, args.localId))
      .run();
    appendOperation(tx, {
      type,
      accountId: row.accountId,
      workspaceId: row.workspaceId,
      eventId: row.eventId,
      entityLocalId: row.id,
      entityServerId: row.serverId,
      payload: {
        includeItems: args.includeItems,
        markedUnitIds,
        previousStatus,
      } satisfies AttendeeDecisionPayload,
      baseline: null,
      idempotencyKey: args.idempotencyKey,
      operationKey: operationKeyFor(type, row.id),
    });
    setSyncStatus(tx, row.id, "pending");
    return "applied";
  });
};

/** synced ← no ops; pending ← active ops; failed ← terminal ops present. */
export const recomputeSyncStatusInTx = (tx: Tx, localId: string): void => {
  const operations = listOperationsForEntity(tx, localId);
  const status =
    operations.length === 0
      ? "synced"
      : operations.some(
            (op) => op.status === "failed" || op.status === "needs_review",
          )
        ? "failed"
        : "pending";
  setSyncStatus(tx, localId, status);
};
