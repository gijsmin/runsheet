import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import { assignedItems } from "@/db/schema";
import type {
  SyncAssignedItemNode,
  SyncAttendeeNode,
} from "@/features/attendees/attendee.types";
import type {
  ItemAssignPayload,
  ItemUnitsPayload,
  OutboxRow,
} from "@/sync/outbox-types";
import { parsePayload } from "@/sync/outbox-types";
import type { AssignedItemStatus, AssignedUnit } from "../item.types";

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];
export type AssignedItemScope = { workspaceId: string; eventId: string };

const toRow = (
  scope: AssignedItemScope,
  attendeeLocalId: string,
  node: SyncAssignedItemNode,
) => ({
  id: node.id,
  attendeeId: attendeeLocalId,
  workspaceId: scope.workspaceId,
  eventId: scope.eventId,
  itemId: node.item.id,
  itemName: node.item.name,
  itemCategory: node.item.category,
  itemColor: node.item.color,
  eventDateId: node.eventDate?.id ?? null,
  status: node.status,
  issuedAt: node.issuedAt,
  createdAt: node.createdAt,
  pendingOp: null,
  deletedLocally: 0,
});

/**
 * Adopts the server's assigned-item rows for a batch of attendees.
 *
 * Rows carrying a `pendingOp` are left untouched: the local intent is newer than
 * anything a pull can say about them, and the ack that clears the flag is what
 * lets the server's version land. `undefined` items means the field wasn't
 * requested (the viewer can't read items), so nothing is touched at all —
 * an empty list would silently delete the operator's own work.
 */
export const mergeAssignedItems = (
  tx: Tx,
  scope: AssignedItemScope,
  rows: readonly { localId: string; node: SyncAttendeeNode }[],
): void => {
  const known = rows.filter((row) => row.node.assignedItems !== undefined);
  if (known.length === 0) return;

  tx.delete(assignedItems)
    .where(
      and(
        inArray(
          assignedItems.attendeeId,
          known.map((row) => row.localId),
        ),
        isNull(assignedItems.pendingOp),
      ),
    )
    .run();

  const values = known.flatMap(({ localId, node }) =>
    (node.assignedItems ?? []).map((item) => toRow(scope, localId, item)),
  );
  if (values.length === 0) return;
  // A unit still carrying local intent keeps its optimistic state.
  tx.insert(assignedItems).values(values).onConflictDoNothing().run();
};

/** Removes cached assigned-item state after item read access is revoked. */
export const evictEventAssignedItems = (db: AppDb, eventId: string): void => {
  db.delete(assignedItems).where(eq(assignedItems.eventId, eventId)).run();
};

/** The units of one attendee, oldest first; optimistically removed ones are gone. */
/**
 * Event-wide unit usage per (item, date) — the add sheet's availability input.
 * PENDING and APPROVED units both consume a limit; locally-removed rows don't.
 * Keyed `itemId:eventDateId` (empty date id for date-less units).
 */
export const countAssignedByItem = (
  db: AppDb,
  scope: AssignedItemScope,
): ReadonlyMap<string, number> => {
  const rows = db
    .select({
      itemId: assignedItems.itemId,
      eventDateId: assignedItems.eventDateId,
      count: sql<number>`COUNT(*)`,
    })
    .from(assignedItems)
    .where(
      and(
        eq(assignedItems.workspaceId, scope.workspaceId),
        eq(assignedItems.eventId, scope.eventId),
        inArray(assignedItems.status, ["PENDING", "APPROVED"]),
        eq(assignedItems.deletedLocally, 0),
      ),
    )
    .groupBy(assignedItems.itemId, assignedItems.eventDateId)
    .all();
  return new Map(
    rows.map((row) => [`${row.itemId}:${row.eventDateId ?? ""}`, row.count]),
  );
};

export const listAssignedUnits = (
  db: AppDb,
  attendeeLocalId: string,
  scope: AssignedItemScope,
): readonly AssignedUnit[] =>
  db
    .select()
    .from(assignedItems)
    .where(
      and(
        eq(assignedItems.attendeeId, attendeeLocalId),
        eq(assignedItems.workspaceId, scope.workspaceId),
        eq(assignedItems.eventId, scope.eventId),
        eq(assignedItems.deletedLocally, 0),
      ),
    )
    .orderBy(asc(assignedItems.createdAt), asc(assignedItems.id))
    .all()
    .map((row) => ({
      id: row.id,
      itemId: row.itemId,
      itemName: row.itemName,
      itemCategory: row.itemCategory,
      itemColor: row.itemColor,
      eventDateId: row.eventDateId,
      status: row.status as AssignedItemStatus,
      issuedAt: row.issuedAt,
      createdAt: row.createdAt,
      pendingOp: row.pendingOp,
    }));

export const ITEM_OPERATION_TYPES = new Set<string>([
  "ITEM_ASSIGN",
  "ITEM_REMOVE",
  "ITEM_APPROVE",
  "ITEM_DECLINE",
  "ITEM_REVOKE",
  "ITEM_ISSUE",
  "ITEM_UNDO_ISSUE",
]);

/**
 * Retires the local intent an acked item operation was carrying, so the server's
 * rows can land in its place.
 *
 * An acked ASSIGN drops the client-side placeholder units outright — the server
 * created its own, with its own ids, and the response carries them. An acked
 * REMOVE drops the rows too: they are gone server-side, and a
 * success-equivalent ack (everything was already removed) brings no response to
 * merge, so leaving them would resurrect what the operator deleted. Everything
 * else addressed real units, which simply lose their flag.
 */
export const clearItemIntent = (tx: Tx, operation: OutboxRow): void => {
  if (operation.type === "ITEM_ASSIGN") {
    const payload = parsePayload<ItemAssignPayload>(operation);
    tx.delete(assignedItems)
      .where(inArray(assignedItems.id, [...payload.unitLocalIds]))
      .run();
    return;
  }

  const payload = parsePayload<ItemUnitsPayload>(operation);
  const unitIds = [...payload.unitIds];
  if (operation.type === "ITEM_REMOVE") {
    tx.delete(assignedItems).where(inArray(assignedItems.id, unitIds)).run();
    return;
  }
  clearUnitIntent(tx, unitIds);
};

/** Lifts the intent flag off specific units so pulls and merges may own them again. */
export const clearUnitIntent = (tx: Tx, unitIds: readonly string[]): void => {
  if (unitIds.length === 0) return;
  tx.update(assignedItems)
    .set({ pendingOp: null })
    .where(inArray(assignedItems.id, [...unitIds]))
    .run();
};
