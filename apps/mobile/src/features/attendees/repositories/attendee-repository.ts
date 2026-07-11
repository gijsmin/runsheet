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
import { recordConflict } from "@/sync/conflict-repository";
import { planDirtyRowMerge } from "@/sync/merge";
import { listOperationsForEntity } from "@/sync/outbox-repository";
import type { AttendeeUpdatePayload } from "@/sync/outbox-types";
import { parseBaseline, parsePayload } from "@/sync/outbox-types";
import type {
  AttendeeListRowModel,
  AttendeeStatusValue,
  StoredCustomField,
  SyncAttendeeNode,
} from "../attendee.types";
import {
  buildAttendeeListWhere,
  type AttendeeListFilter,
} from "../lib/attendee-search";
import { serverNodeToRowValues } from "./attendee-row-mappers";

export const listAttendees = (
  db: AppDb,
  filter: AttendeeListFilter,
): AttendeeListRowModel[] => {
  const rows = db
    .select({
      localId: attendees.id,
      name: attendees.name,
      displayId: attendees.displayId,
      guestlistName: guestlists.name,
      guestlistColor: guestlists.color,
      status: attendees.status,
      syncStatus: attendees.syncStatus,
      deletedRemotely: attendees.deletedRemotely,
      checkedIn: sql<number>`EXISTS (SELECT 1 FROM ${checkIns} WHERE ${checkIns.attendeeId} = ${attendees.id})`,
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
    guestlistName: row.guestlistName,
    guestlistColor: row.guestlistColor,
    status: row.status as AttendeeStatusValue,
    checkedIn: row.checkedIn === 1,
    syncStatus: row.syncStatus as AttendeeListRowModel["syncStatus"],
    deletedRemotely: row.deletedRemotely === 1,
  }));
};

export type AttendeeDetailModel = {
  localId: string;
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

export const getAttendeeDetail = (
  db: AppDb,
  localId: string,
): AttendeeDetailModel | null => {
  const rows = db
    .select()
    .from(attendees)
    .where(eq(attendees.id, localId))
    .all();
  const [row] = rows;
  if (!row) return null;

  const guestlistRows = db
    .select()
    .from(guestlists)
    .where(eq(guestlists.id, row.guestlistId))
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
    .where(eq(attendeeCustomFieldValues.attendeeId, localId))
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
    .where(eq(assignedItems.attendeeId, localId))
    .all();

  const checkInRows = db
    .select()
    .from(checkIns)
    .where(eq(checkIns.attendeeId, localId))
    .all();

  let eventDateIds: string[] = [];
  try {
    eventDateIds = JSON.parse(row.eventDateIdsJson) as string[];
  } catch {
    eventDateIds = [];
  }

  return {
    localId: row.id,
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
    for (const node of nodes) {
      const existingRows = tx
        .select()
        .from(attendees)
        .where(eq(attendees.serverId, node.id))
        .all();
      const existing = existingRows[0] ?? null;

      if (existing && existing.syncStatus !== "synced") {
        // Local pending work: reconcile via the baseline merge rules — local
        // values are never silently overwritten; the generation bump keeps
        // the sweep from treating the row as vanished.
        mergeDirtyRow(tx, scope, existing, node);
        continue;
      }

      if (node.deletedAt !== null) {
        if (existing) removeAttendeeRow(tx, existing.id);
        continue;
      }

      const values = serverNodeToRowValues(node, {
        accountId: scope.accountId,
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        guestlistName: scope.guestlistNamesById.get(node.guestlist.id) ?? null,
        syncGeneration: scope.syncGeneration,
        nowIso,
      });

      tx.insert(attendees)
        .values(values)
        .onConflictDoUpdate({ target: attendees.serverId, set: values })
        .run();

      const localId = existing?.id ?? node.id;
      replaceChildRows(tx, localId, scope, node);
    }
  });
};

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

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
  },
  row: typeof attendees.$inferSelect,
  node: SyncAttendeeNode,
): void => {
  tx.update(attendees)
    .set({
      syncGeneration: scope.syncGeneration,
      serverVersion: node.version,
      serverUpdatedAt: node.updatedAt,
    })
    .where(eq(attendees.id, row.id))
    .run();

  const operations = listOperationsForEntity(tx, row.id);

  if (node.deletedAt !== null) {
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

  const updateOp = operations.find(
    (op) =>
      op.type === "ATTENDEE_UPDATE" &&
      (op.status === "pending" || op.status === "failed"),
  );
  const plan = planDirtyRowMerge({
    node,
    baseline: updateOp ? parseBaseline(updateOp) : null,
    localPatch: updateOp ? parsePayload<AttendeeUpdatePayload>(updateOp) : {},
    localRow: {
      name: row.name,
      email: row.email,
      guestlistId: row.guestlistId,
      eventDateIds: JSON.parse(row.eventDateIdsJson) as string[],
    },
  });

  if (plan.action === "conflict") {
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

  if (plan.action === "rebase" && updateOp) {
    const baseline = parseBaseline(updateOp);
    tx.update(outboxOperations)
      .set({
        baselineJson: JSON.stringify({
          baseVersion: plan.newBaseVersion,
          fields: baseline?.fields ?? {},
        }),
        // A failed version-conflict retry becomes sendable again after rebase.
        ...(updateOp.status === "failed"
          ? { status: "pending", nextAttemptAt: null }
          : {}),
      })
      .where(eq(outboxOperations.id, updateOp.id))
      .run();
    const touched = new Set(Object.keys(baseline?.fields ?? {}));
    tx.update(attendees)
      .set({
        ...(touched.has("name") ? {} : { name: plan.serverFields.name }),
        ...(touched.has("email") ? {} : { email: plan.serverFields.email }),
        ...(touched.has("guestlistId")
          ? {}
          : { guestlistId: plan.serverFields.guestlistId }),
        ...(touched.has("eventDateIds")
          ? {}
          : {
              eventDateIdsJson: JSON.stringify(
                plan.serverFields.eventDateIds ?? [],
              ),
            }),
        ...(updateOp.status === "failed" ? { syncStatus: "pending" } : {}),
      })
      .where(eq(attendees.id, row.id))
      .run();
  }
};

const removeAttendeeRow = (tx: Tx, localId: string): void => {
  tx.delete(attendeeCustomFieldValues)
    .where(eq(attendeeCustomFieldValues.attendeeId, localId))
    .run();
  tx.delete(assignedItems).where(eq(assignedItems.attendeeId, localId)).run();
  tx.delete(checkIns).where(eq(checkIns.attendeeId, localId)).run();
  tx.delete(attendees).where(eq(attendees.id, localId)).run();
};

const replaceChildRows = (
  tx: Tx,
  localId: string,
  scope: { workspaceId: string; eventId: string },
  node: SyncAttendeeNode,
): void => {
  tx.delete(attendeeCustomFieldValues)
    .where(eq(attendeeCustomFieldValues.attendeeId, localId))
    .run();
  for (const value of node.customFieldValues) {
    tx.insert(attendeeCustomFieldValues)
      .values({
        attendeeId: localId,
        customFieldId: value.customField.id,
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        valueJson: value.value === null ? null : JSON.stringify(value.value),
      })
      .run();
  }

  tx.delete(assignedItems).where(eq(assignedItems.attendeeId, localId)).run();
  for (const item of node.assignedItems) {
    tx.insert(assignedItems)
      .values({
        id: item.id,
        attendeeId: localId,
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        itemId: item.item.id,
        itemName: item.item.name,
        itemCategory: item.item.category,
        eventDateId: item.eventDate?.id ?? null,
        status: item.status,
        issuedAt: item.issuedAt,
      })
      .run();
  }

  // Adopt the server's active check-ins wholesale for clean rows; pending
  // local check-ins only exist on rows the caller skipped above.
  tx.delete(checkIns).where(eq(checkIns.attendeeId, localId)).run();
  for (const checkIn of node.checkIns) {
    tx.insert(checkIns)
      .values({
        id: checkIn.id,
        attendeeId: localId,
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        eventDateId: checkIn.eventDate?.id ?? "",
        checkedInAt: checkIn.checkedInAt,
        checkedInByName: checkedInByName(checkIn.checkedInBy),
        pending: 0,
      })
      .run();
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
      .select({ id: attendees.id, syncStatus: attendees.syncStatus })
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
    const dirtyIds = stale
      .filter((row) => row.syncStatus !== "synced")
      .map((row) => row.id);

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
      tx.update(attendees)
        .set({ deletedRemotely: 1 })
        .where(inArray(attendees.id, dirtyIds))
        .run();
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
