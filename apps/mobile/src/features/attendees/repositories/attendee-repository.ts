import { and, asc, eq, inArray, lt, ne, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import {
  assignedItems,
  attendeeCustomFieldValues,
  attendees,
  checkIns,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import { mergeAssignedItems } from "@/features/items/repositories/assigned-item-repository";
import { recordConflict } from "@/sync/conflict-repository";
import { planDirtyRowMerge } from "@/sync/merge";
import { listOperationsForEntity } from "@/sync/outbox-repository";
import type { AttendeeUpdatePayload, OutboxRow } from "@/sync/outbox-types";
import { parseBaseline, parsePayload } from "@/sync/outbox-types";
import type {
  AttendeeListRowModel,
  AttendeeStatusValue,
  StoredCustomField,
  SyncAttendeeNode,
} from "../attendee.types";
import {
  type AttendeeListFilter,
  attendsDateCondition,
  buildAttendeeListWhere,
} from "../lib/attendee-search";
import {
  mergeAttendeeRelations,
  mergeAttendeeRemarks,
} from "./attendee-remark-repository";
import { buildSearchText, serverNodeToRowValues } from "./attendee-row-mappers";

export const listAttendees = (
  db: AppDb,
  filter: AttendeeListFilter,
): AttendeeListRowModel[] => {
  const dateId = filter.selectedDateId ?? "";
  const rows = db
    .select({
      localId: attendees.id,
      name: attendees.name,
      displayId: attendees.displayId,
      guestlistId: attendees.guestlistId,
      guestlistName: guestlists.name,
      guestlistColor: guestlists.color,
      status: attendees.status,
      syncStatus: attendees.syncStatus,
      deletedRemotely: attendees.deletedRemotely,
      // The check-in column is scoped to the selected event date.
      checkedInAt: sql<
        string | null
      >`(SELECT ${checkIns.checkedInAt} FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id} AND ${checkIns.eventDateId} = ${dateId})`,
      checkInPending: sql<
        number | null
      >`(SELECT ${checkIns.pending} FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id} AND ${checkIns.eventDateId} = ${dateId})`,
      attendsSelectedDate: attendsDateCondition(dateId).mapWith(Number),
    })
    .from(attendees)
    .leftJoin(guestlists, eq(guestlists.id, attendees.guestlistId))
    .where(buildAttendeeListWhere(filter))
    .orderBy(asc(attendees.name), asc(attendees.id))
    .all();

  return rows.map((row) => ({
    localId: row.localId,
    name: row.name,
    displayId: row.displayId,
    guestlistId: row.guestlistId,
    guestlistName: row.guestlistName,
    guestlistColor: row.guestlistColor,
    status: row.status as AttendeeStatusValue,
    checkedInAt: row.checkedInAt,
    checkInPending: row.checkInPending === 1,
    attendsSelectedDate: row.attendsSelectedDate === 1,
    syncStatus: row.syncStatus as AttendeeListRowModel["syncStatus"],
    deletedRemotely: row.deletedRemotely === 1,
  }));
};

/** Number of matching attendees for a (possibly staged) filter — the sheet's live count. */
export const countAttendees = (
  db: AppDb,
  filter: AttendeeListFilter,
): number => {
  const rows = db
    .select({ count: sql<number>`COUNT(*)` })
    .from(attendees)
    .where(buildAttendeeListWhere(filter))
    .all();
  return rows[0]?.count ?? 0;
};

export type CheckInStats = {
  /** Check-ins recorded on the selected date. */
  checkedIn: number;
  /** Approved attendees attending the selected date without a check-in on it. */
  remaining: number;
};

/** Header counts for the selected event date. */
export const countCheckInStats = (
  db: AppDb,
  scope: {
    workspaceId: string;
    eventId: string;
    selectedDateId: string | null;
  },
): CheckInStats => {
  const dateId = scope.selectedDateId ?? "";
  const base = and(
    eq(attendees.workspaceId, scope.workspaceId),
    eq(attendees.eventId, scope.eventId),
    eq(attendees.deletedRemotely, 0),
  );
  const checkedInRows = db
    .select({ count: sql<number>`COUNT(*)` })
    .from(attendees)
    .where(
      and(
        base,
        sql`EXISTS (SELECT 1 FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id} AND ${checkIns.eventDateId} = ${dateId})`,
      ),
    )
    .all();
  const remainingRows = db
    .select({ count: sql<number>`COUNT(*)` })
    .from(attendees)
    .where(
      and(
        base,
        eq(attendees.status, "APPROVED"),
        attendsDateCondition(dateId),
        sql`NOT EXISTS (SELECT 1 FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id} AND ${checkIns.eventDateId} = ${dateId})`,
      ),
    )
    .all();
  return {
    checkedIn: checkedInRows[0]?.count ?? 0,
    remaining: remainingRows[0]?.count ?? 0,
  };
};

/** Check-in counts per event date — the date selector's subtitles. */
export const countCheckInsByDate = (
  db: AppDb,
  scope: { workspaceId: string; eventId: string },
): ReadonlyMap<string, number> => {
  const rows = db
    .select({
      eventDateId: checkIns.eventDateId,
      count: sql<number>`COUNT(*)`,
    })
    .from(checkIns)
    .where(
      and(
        eq(checkIns.workspaceId, scope.workspaceId),
        eq(checkIns.eventId, scope.eventId),
      ),
    )
    .groupBy(checkIns.eventDateId)
    .all();
  return new Map(rows.map((row) => [row.eventDateId, row.count]));
};

export type AttendeeDetailModel = {
  localId: string;
  accountId: string;
  serverId: string | null;
  eventId: string;
  workspaceId: string;
  name: string;
  email: string | null;
  displayId: string | null;
  status: AttendeeStatusValue;
  guestlist: {
    id: string;
    name: string | null;
    color: string | null;
    customFields: readonly StoredCustomField[];
  };
  eventDateIds: readonly string[];
  customFieldValues: ReadonlyMap<string, unknown>;
  assignedItems: readonly {
    id: string;
    itemName: string;
    itemCategory: string;
    status: string;
    issuedAt: string | null;
    eventDateId: string | null;
  }[];
  activeCheckIns: readonly {
    id: string;
    eventDateId: string;
    checkedInAt: string;
    checkedInByName: string | null;
    pending: boolean;
  }[];
  syncStatus: AttendeeListRowModel["syncStatus"];
  deletedRemotely: boolean;
  serverVersion: number | null;
};

export type AttendeeDetailScope = {
  accountId: string;
  workspaceId: string;
  eventId: string;
};

export const getAttendeeDetail = (
  db: AppDb,
  localId: string,
  scope: AttendeeDetailScope,
): AttendeeDetailModel | null => {
  const rows = db
    .select()
    .from(attendees)
    .where(
      and(
        eq(attendees.id, localId),
        eq(attendees.accountId, scope.accountId),
        eq(attendees.workspaceId, scope.workspaceId),
        eq(attendees.eventId, scope.eventId),
      ),
    )
    .all();
  const [row] = rows;
  if (!row) return null;

  const guestlistRows = db
    .select()
    .from(guestlists)
    .where(
      and(
        eq(guestlists.id, row.guestlistId),
        eq(guestlists.workspaceId, scope.workspaceId),
        eq(guestlists.eventId, scope.eventId),
      ),
    )
    .all();
  const guestlistRow = guestlistRows[0] ?? null;

  let customFields: StoredCustomField[] = [];
  if (guestlistRow) {
    try {
      customFields = JSON.parse(
        guestlistRow.customFieldsJson,
      ) as StoredCustomField[];
    } catch {
      customFields = [];
    }
  }

  const valueRows = db
    .select()
    .from(attendeeCustomFieldValues)
    .where(
      and(
        eq(attendeeCustomFieldValues.attendeeId, localId),
        eq(attendeeCustomFieldValues.workspaceId, scope.workspaceId),
        eq(attendeeCustomFieldValues.eventId, scope.eventId),
      ),
    )
    .all();
  const values = new Map<string, unknown>();
  for (const valueRow of valueRows) {
    values.set(
      valueRow.customFieldId,
      valueRow.valueJson === null ? null : JSON.parse(valueRow.valueJson),
    );
  }

  const itemRows = db
    .select()
    .from(assignedItems)
    .where(
      and(
        eq(assignedItems.attendeeId, localId),
        eq(assignedItems.workspaceId, scope.workspaceId),
        eq(assignedItems.eventId, scope.eventId),
      ),
    )
    .all();

  const checkInRows = db
    .select()
    .from(checkIns)
    .where(
      and(
        eq(checkIns.attendeeId, localId),
        eq(checkIns.workspaceId, scope.workspaceId),
        eq(checkIns.eventId, scope.eventId),
      ),
    )
    .all();

  let eventDateIds: string[] = [];
  try {
    eventDateIds = JSON.parse(row.eventDateIdsJson) as string[];
  } catch {
    eventDateIds = [];
  }

  return {
    localId: row.id,
    accountId: row.accountId,
    serverId: row.serverId,
    eventId: row.eventId,
    workspaceId: row.workspaceId,
    name: row.name,
    email: row.email,
    displayId: row.displayId,
    status: row.status as AttendeeStatusValue,
    guestlist: {
      id: row.guestlistId,
      name: guestlistRow?.name ?? null,
      color: guestlistRow?.color ?? null,
      customFields,
    },
    eventDateIds,
    customFieldValues: values,
    assignedItems: itemRows.map((item) => ({
      id: item.id,
      itemName: item.itemName,
      itemCategory: item.itemCategory,
      status: item.status,
      issuedAt: item.issuedAt,
      eventDateId: item.eventDateId,
    })),
    activeCheckIns: checkInRows.map((checkIn) => ({
      id: checkIn.id,
      eventDateId: checkIn.eventDateId,
      checkedInAt: checkIn.checkedInAt,
      checkedInByName: checkIn.checkedInByName,
      pending: checkIn.pending === 1,
    })),
    syncStatus: row.syncStatus as AttendeeListRowModel["syncStatus"],
    deletedRemotely: row.deletedRemotely === 1,
    serverVersion: row.serverVersion,
  };
};

const checkedInByName = (
  by: { firstName: string | null; lastName: string | null } | null,
): string | null => {
  if (!by) return null;
  const name = `${by.firstName ?? ""} ${by.lastName ?? ""}`.trim();
  return name.length > 0 ? name : null;
};

/**
 * Applies one page of pulled server nodes inside a single transaction.
 * Rows with local pending work (syncStatus != synced) are left untouched here —
 * the merge layer (sync write path) reconciles those explicitly. Tombstones
 * (deletedAt set) remove clean rows entirely.
 */
export const applyPulledAttendees = (
  db: AppDb,
  scope: {
    accountId: string;
    workspaceId: string;
    eventId: string;
    syncGeneration: number;
    guestlistNamesById: ReadonlyMap<string, string>;
  },
  nodes: readonly SyncAttendeeNode[],
): void => {
  const nowIso = new Date().toISOString();

  db.transaction((tx) => {
    const serverIds = nodes.map((node) => node.id);
    const existingRows =
      serverIds.length === 0
        ? []
        : tx
            .select()
            .from(attendees)
            .where(inArray(attendees.serverId, serverIds))
            .all();
    const existingByServerId = new Map(
      existingRows.map((row) => [row.serverId, row]),
    );
    const cleanRows: { localId: string; node: SyncAttendeeNode }[] = [];
    const deletedLocalIds: string[] = [];

    for (const node of nodes) {
      const existing = existingByServerId.get(node.id) ?? null;

      if (existing && existing.syncStatus !== "synced") {
        // Local pending work: reconcile via the baseline merge rules — local
        // values are never silently overwritten; the generation bump keeps
        // the sweep from treating the row as vanished.
        mergeDirtyRow(tx, scope, existing, node);
        continue;
      }

      if (node.deletedAt !== null) {
        if (existing) deletedLocalIds.push(existing.id);
        continue;
      }

      const localId = existing?.id ?? node.id;
      const values = serverNodeToRowValues(node, {
        accountId: scope.accountId,
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        guestlistName: scope.guestlistNamesById.get(node.guestlist.id) ?? null,
        syncGeneration: scope.syncGeneration,
        nowIso,
      });

      tx.insert(attendees)
        .values({ ...values, id: localId })
        .onConflictDoUpdate({
          target: attendees.serverId,
          set: { ...values, id: localId },
        })
        .run();
      cleanRows.push({ localId, node });
    }

    if (deletedLocalIds.length > 0) {
      tx.delete(attendees).where(inArray(attendees.id, deletedLocalIds)).run();
    }

    replaceCleanChildRows(tx, cleanRows, scope);
  });
};

/** Removes cached check-in state after `checkin.view` is revoked. */
export const evictEventCheckIns = (db: AppDb, eventId: string): void => {
  db.delete(checkIns).where(eq(checkIns.eventId, eventId)).run();
};

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

/** True while a queued restore claims the entity's remote deletion. */
const hasActiveRestore = (operations: readonly OutboxRow[]): boolean =>
  operations.some(
    (operation) =>
      operation.type === "ATTENDEE_RESTORE" &&
      (operation.status === "pending" || operation.status === "inflight"),
  );

const mergeUpdatePatches = (
  operations: readonly OutboxRow[],
): AttendeeUpdatePayload => {
  const merged: AttendeeUpdatePayload = {};
  const customValues = new Map<string, unknown>();
  for (const operation of operations) {
    const patch = parsePayload<AttendeeUpdatePayload>(operation);
    if (patch.name !== undefined) merged.name = patch.name;
    if (patch.email !== undefined) merged.email = patch.email;
    if (patch.guestlistId !== undefined) merged.guestlistId = patch.guestlistId;
    if (patch.eventDateIds !== undefined) {
      merged.eventDateIds = patch.eventDateIds;
    }
    for (const value of patch.customFieldValues ?? []) {
      customValues.set(value.customFieldId, value.value);
    }
  }
  if (customValues.size > 0) {
    merged.customFieldValues = [...customValues].map(
      ([customFieldId, value]) => ({ customFieldId, value }),
    );
  }
  return merged;
};

/**
 * Reconciles a pulled node with a row that has pending local work:
 * - tombstone → flag deletedRemotely + record a __deleted__ conflict
 * - fields conflict per the baseline rules → record + mark conflict
 * - otherwise → rebase the queued update's baseVersion onto the server's
 *   version and adopt server values for untouched fields
 */
const mergeDirtyRow = (
  tx: Tx,
  scope: {
    accountId: string;
    workspaceId: string;
    eventId: string;
    syncGeneration: number;
    guestlistNamesById: ReadonlyMap<string, string>;
  },
  row: typeof attendees.$inferSelect,
  node: SyncAttendeeNode,
): void => {
  const operations = listOperationsForEntity(tx, row.id);
  // A dirty row without a durable operation is inconsistent local state. Keep
  // its values intact instead of guessing which fields are safe to replace;
  // only retain it in the current pull generation for later recovery.
  if (operations.length === 0) {
    tx.update(attendees)
      .set({ syncGeneration: scope.syncGeneration })
      .where(eq(attendees.id, row.id))
      .run();
    return;
  }
  // A queued approve/decline owns the local status optimistically — don't let a
  // pull revert it before the decision is acknowledged.
  const decisionPending = operations.some(
    (op) =>
      (op.type === "ATTENDEE_APPROVE" || op.type === "ATTENDEE_DECLINE") &&
      (op.status === "pending" || op.status === "inflight"),
  );

  tx.update(attendees)
    .set({
      syncGeneration: scope.syncGeneration,
      displayNumber: node.displayNumber,
      displayId: node.displayId,
      ...(decisionPending ? {} : { status: node.status }),
      source: node.source,
      serverVersion: node.version,
      serverUpdatedAt: node.updatedAt,
      serverCreatedAt: node.createdAt,
    })
    .where(eq(attendees.id, row.id))
    .run();

  if (node.deletedAt !== null) {
    // A queued ATTENDEE_RESTORE owns this tombstone (keep-local on a deletion
    // conflict). Re-recording the conflict would block its dispatch — the
    // outbox skips entities with an unresolved conflict — and deadlock it.
    if (hasActiveRestore(operations)) return;
    recordConflict(tx, {
      accountId: scope.accountId,
      workspaceId: scope.workspaceId,
      eventId: scope.eventId,
      entityLocalId: row.id,
      fields: ["__deleted__"],
      serverSnapshot: { deletedAt: node.deletedAt },
      localSnapshot: { name: row.name, email: row.email },
      outboxOperationIds: operations.map((op) => op.id),
    });
    tx.update(attendees)
      .set({ deletedRemotely: 1, syncStatus: "conflict" })
      .where(eq(attendees.id, row.id))
      .run();
    return;
  }

  const updateOps = operations.filter(
    (operation) => operation.type === "ATTENDEE_UPDATE",
  );
  const updateOp = updateOps[0];
  const firstPatch = updateOp
    ? parsePayload<AttendeeUpdatePayload>(updateOp)
    : {};
  const localPatch = mergeUpdatePatches(updateOps);
  const plan = planDirtyRowMerge({
    node,
    baseline: updateOp ? parseBaseline(updateOp) : null,
    localPatch: firstPatch,
    localRow: {
      name: row.name,
      email: row.email,
      guestlistId: row.guestlistId,
      eventDateIds: JSON.parse(row.eventDateIdsJson) as string[],
    },
  });

  adoptDirtyRemoteChildren(tx, scope, row.id, node, localPatch, operations);

  if (plan.action === "conflict") {
    adoptUntouchedServerFields(
      tx,
      scope,
      row,
      node.displayId,
      plan.serverFields,
      localPatch,
    );
    recordConflict(tx, {
      accountId: scope.accountId,
      workspaceId: scope.workspaceId,
      eventId: scope.eventId,
      entityLocalId: row.id,
      fields: plan.conflictFields,
      serverSnapshot: plan.serverSnapshot,
      localSnapshot: plan.localSnapshot,
      outboxOperationIds: operations.map((op) => op.id),
    });
    tx.update(attendees)
      .set({ syncStatus: "conflict" })
      .where(eq(attendees.id, row.id))
      .run();
    return;
  }

  const rebasableUpdate =
    updateOp &&
    (updateOp.status !== "failed" || updateOp.lastErrorCategory === "conflict")
      ? updateOp
      : null;
  if (plan.action === "rebase") {
    if (rebasableUpdate) {
      const baseline = parseBaseline(rebasableUpdate);
      tx.update(outboxOperations)
        .set({
          baselineJson: JSON.stringify({
            baseVersion: plan.newBaseVersion,
            fields: baseline?.fields ?? {},
          }),
          // A failed version-conflict retry becomes sendable again after rebase.
          ...(rebasableUpdate.status === "failed"
            ? { status: "pending", nextAttemptAt: null }
            : {}),
        })
        .where(eq(outboxOperations.id, rebasableUpdate.id))
        .run();
    }
    adoptUntouchedServerFields(
      tx,
      scope,
      row,
      node.displayId,
      plan.serverFields,
      localPatch,
    );
    if (rebasableUpdate?.status === "failed") {
      tx.update(attendees)
        .set({ syncStatus: "pending" })
        .where(eq(attendees.id, row.id))
        .run();
    }
  }
};

const adoptUntouchedServerFields = (
  tx: Tx,
  scope: { guestlistNamesById: ReadonlyMap<string, string> },
  row: typeof attendees.$inferSelect,
  displayId: string,
  server: {
    name?: string;
    email?: string | null;
    guestlistId?: string;
    eventDateIds?: readonly string[];
  },
  localPatch: AttendeeUpdatePayload,
): void => {
  const name =
    localPatch.name === undefined ? (server.name ?? row.name) : row.name;
  const email =
    localPatch.email === undefined ? (server.email ?? null) : row.email;
  const guestlistId =
    localPatch.guestlistId === undefined
      ? (server.guestlistId ?? row.guestlistId)
      : row.guestlistId;
  tx.update(attendees)
    .set({
      name,
      email,
      guestlistId,
      ...(localPatch.eventDateIds === undefined
        ? { eventDateIdsJson: JSON.stringify(server.eventDateIds ?? []) }
        : {}),
      searchText: buildSearchText({
        name,
        email,
        displayId,
        guestlistName: scope.guestlistNamesById.get(guestlistId) ?? null,
      }),
    })
    .where(eq(attendees.id, row.id))
    .run();
};

const adoptDirtyRemoteChildren = (
  tx: Tx,
  scope: { workspaceId: string; eventId: string },
  localId: string,
  node: SyncAttendeeNode,
  localPatch: AttendeeUpdatePayload,
  operations: readonly (typeof outboxOperations.$inferSelect)[],
): void => {
  const locallyEditedFields = new Set(
    (localPatch.customFieldValues ?? []).map((value) => value.customFieldId),
  );
  const serverFields = new Map(
    node.customFieldValues.map((value) => [value.customField.id, value.value]),
  );
  const currentFields = tx
    .select()
    .from(attendeeCustomFieldValues)
    .where(eq(attendeeCustomFieldValues.attendeeId, localId))
    .all();
  for (const current of currentFields) {
    if (
      !locallyEditedFields.has(current.customFieldId) &&
      !serverFields.has(current.customFieldId)
    ) {
      tx.delete(attendeeCustomFieldValues)
        .where(
          and(
            eq(attendeeCustomFieldValues.attendeeId, localId),
            eq(attendeeCustomFieldValues.customFieldId, current.customFieldId),
          ),
        )
        .run();
    }
  }
  for (const [customFieldId, value] of serverFields) {
    if (locallyEditedFields.has(customFieldId)) continue;
    tx.insert(attendeeCustomFieldValues)
      .values({
        attendeeId: localId,
        customFieldId,
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        valueJson: value === null ? null : JSON.stringify(value),
      })
      .onConflictDoUpdate({
        target: [
          attendeeCustomFieldValues.attendeeId,
          attendeeCustomFieldValues.customFieldId,
        ],
        set: { valueJson: value === null ? null : JSON.stringify(value) },
      })
      .run();
  }

  mergeAssignedItems(tx, scope, [{ localId, node }]);
  mergeAttendeeRemarks(tx, scope, [{ localId, node }]);
  mergeAttendeeRelations(tx, scope, [{ localId, node }]);

  const locallyUndoneDates = new Set(
    operations
      .filter((operation) => operation.type === "CHECK_IN_UNDO")
      .map(
        (operation) =>
          parsePayload<{ eventDateId: string | null }>(operation).eventDateId ??
          "",
      ),
  );
  tx.delete(checkIns)
    .where(and(eq(checkIns.attendeeId, localId), eq(checkIns.pending, 0)))
    .run();
  const remoteCheckIns = node.checkIns.filter(
    (checkIn) => !locallyUndoneDates.has(checkIn.eventDate?.id ?? ""),
  );
  if (remoteCheckIns.length > 0) {
    tx.insert(checkIns)
      .values(
        remoteCheckIns.map((checkIn) => ({
          id: checkIn.id,
          attendeeId: localId,
          workspaceId: scope.workspaceId,
          eventId: scope.eventId,
          eventDateId: checkIn.eventDate?.id ?? "",
          checkedInAt: checkIn.checkedInAt,
          checkedInByName: checkedInByName(checkIn.checkedInBy),
          pending: 0,
        })),
      )
      .onConflictDoNothing()
      .run();
  }
};

const replaceCleanChildRows = (
  tx: Tx,
  rows: readonly { localId: string; node: SyncAttendeeNode }[],
  scope: { workspaceId: string; eventId: string },
): void => {
  const localIds = rows.map((row) => row.localId);
  if (localIds.length === 0) return;

  tx.delete(attendeeCustomFieldValues)
    .where(inArray(attendeeCustomFieldValues.attendeeId, localIds))
    .run();
  const fieldValues = rows.flatMap(({ localId, node }) =>
    node.customFieldValues.map((value) => ({
      attendeeId: localId,
      customFieldId: value.customField.id,
      workspaceId: scope.workspaceId,
      eventId: scope.eventId,
      valueJson: value.value === null ? null : JSON.stringify(value.value),
    })),
  );
  if (fieldValues.length > 0) {
    tx.insert(attendeeCustomFieldValues).values(fieldValues).run();
  }

  mergeAssignedItems(tx, scope, rows);
  mergeAttendeeRemarks(tx, scope, rows);
  mergeAttendeeRelations(tx, scope, rows);

  // Adopt the server's active check-ins wholesale for clean rows; pending
  // local check-ins only exist on rows the caller skipped above.
  tx.delete(checkIns).where(inArray(checkIns.attendeeId, localIds)).run();
  const pulledCheckIns = rows.flatMap(({ localId, node }) =>
    node.checkIns.map((checkIn) => ({
      id: checkIn.id,
      attendeeId: localId,
      workspaceId: scope.workspaceId,
      eventId: scope.eventId,
      eventDateId: checkIn.eventDate?.id ?? "",
      checkedInAt: checkIn.checkedInAt,
      checkedInByName: checkedInByName(checkIn.checkedInBy),
      pending: 0,
    })),
  );
  if (pulledCheckIns.length > 0) {
    tx.insert(checkIns).values(pulledCheckIns).run();
  }
};

/**
 * After a full initial pull, rows that were not touched by the new generation
 * vanished server-side. Clean rows are removed; rows with local work are kept
 * and flagged (the conflict layer surfaces them).
 */
export const sweepAbsentAttendees = (
  db: AppDb,
  scope: { eventId: string; syncGeneration: number },
): void => {
  db.transaction((tx) => {
    const stale = tx
      .select({
        id: attendees.id,
        accountId: attendees.accountId,
        workspaceId: attendees.workspaceId,
        eventId: attendees.eventId,
        name: attendees.name,
        email: attendees.email,
        syncStatus: attendees.syncStatus,
      })
      .from(attendees)
      .where(
        and(
          eq(attendees.eventId, scope.eventId),
          lt(attendees.syncGeneration, scope.syncGeneration),
          sql`${attendees.serverId} IS NOT NULL`,
        ),
      )
      .all();

    const cleanIds = stale
      .filter((row) => row.syncStatus === "synced")
      .map((row) => row.id);
    const dirtyRows = stale.filter((row) => row.syncStatus !== "synced");
    const dirtyIds = dirtyRows.map((row) => row.id);

    if (cleanIds.length > 0) {
      tx.delete(attendeeCustomFieldValues)
        .where(inArray(attendeeCustomFieldValues.attendeeId, cleanIds))
        .run();
      tx.delete(assignedItems)
        .where(inArray(assignedItems.attendeeId, cleanIds))
        .run();
      tx.delete(checkIns).where(inArray(checkIns.attendeeId, cleanIds)).run();
      tx.delete(attendees).where(inArray(attendees.id, cleanIds)).run();
    }
    if (dirtyIds.length > 0) {
      const conflictIds: string[] = [];
      for (const row of dirtyRows) {
        const operations = listOperationsForEntity(tx, row.id);
        // Same rule as the tombstone merge: a queued restore owns the removal.
        if (hasActiveRestore(operations)) continue;
        conflictIds.push(row.id);
        recordConflict(tx, {
          accountId: row.accountId,
          workspaceId: row.workspaceId,
          eventId: row.eventId,
          entityLocalId: row.id,
          fields: ["__deleted__"],
          serverSnapshot: { deleted: true },
          localSnapshot: { name: row.name, email: row.email },
          outboxOperationIds: operations.map((operation) => operation.id),
        });
      }
      if (conflictIds.length > 0) {
        tx.update(attendees)
          .set({ deletedRemotely: 1, syncStatus: "conflict" })
          .where(inArray(attendees.id, conflictIds))
          .run();
      }
    }
  });
};

/** Attendee count for the active event (sync screen + selector). */
export const countAttendeesForEvent = (db: AppDb, eventId: string): number => {
  const rows = db
    .select({ count: sql<number>`COUNT(*)` })
    .from(attendees)
    .where(
      and(eq(attendees.eventId, eventId), ne(attendees.deletedRemotely, 1)),
    )
    .all();
  return rows[0]?.count ?? 0;
};

/** Downloaded attendee counts for every event in one workspace. */
export const countAttendeesByEvent = (
  db: AppDb,
  workspaceId: string,
): ReadonlyMap<string, number> => {
  const rows = db
    .select({ eventId: attendees.eventId, count: sql<number>`COUNT(*)` })
    .from(attendees)
    .where(
      and(
        eq(attendees.workspaceId, workspaceId),
        ne(attendees.deletedRemotely, 1),
      ),
    )
    .groupBy(attendees.eventId)
    .all();
  return new Map(rows.map((row) => [row.eventId, row.count]));
};
