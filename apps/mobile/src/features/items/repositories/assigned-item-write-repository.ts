import { eq, inArray } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import type { OutboxOperationType } from "@/db/schema";
import { assignedItems, attendees, outboxOperations } from "@/db/schema";
import { recomputeSyncStatusInTx } from "@/features/attendees/repositories/attendee-write-repository";
import {
  appendOperation,
  listOperationsForEntity,
} from "@/sync/outbox-repository";
import type {
  ItemAssignPayload,
  ItemUnitsPayload,
  OutboxRow,
} from "@/sync/outbox-types";
import {
  itemGroupScope,
  operationKeyFor,
  parsePayload,
} from "@/sync/outbox-types";
import type { CatalogItem } from "../item.types";

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

const nowIso = () => new Date().toISOString();

/**
 * An operation is still ours to rewrite only if it has never left the device.
 * Once a send has been attempted the payload is frozen — the server may already
 * have it, and mutating it would make a replay hash differently.
 */
const unattempted = (
  operations: readonly OutboxRow[],
  type: OutboxOperationType,
  key: string,
): OutboxRow | null =>
  [...operations]
    .reverse()
    .find(
      (operation) =>
        operation.type === type &&
        operation.operationKey === key &&
        operation.status === "pending" &&
        operation.attemptCount === 0 &&
        operation.lastAttemptAt === null,
    ) ?? null;

// One ACTIVE operation per key (partial unique index). A second operation for
// the same grouped row while the first is in flight gets a disambiguated key.
const keyFor = (
  operations: readonly OutboxRow[],
  key: string,
  idempotencyKey: string,
): string => {
  const active = operations.some(
    (operation) =>
      (operation.operationKey === key ||
        operation.operationKey.startsWith(`${key}#`)) &&
      (operation.status === "pending" || operation.status === "inflight"),
  );
  return active ? `${key}#${idempotencyKey}` : key;
};

const attendeeFor = (tx: Tx, localId: string) =>
  tx.select().from(attendees).where(eq(attendees.id, localId)).all()[0] ?? null;

export type AssignItemArgs = {
  attendeeLocalId: string;
  item: Pick<CatalogItem, "id" | "name" | "category" | "color">;
  eventDateId: string | null;
  quantity: number;
  /** Null lets the server apply its permission-aware default. */
  approvalIntent: "PENDING_REVIEW" | "APPROVED" | null;
  /** Optimistic status for the placeholder units, mirroring that default. */
  optimisticStatus: "PENDING" | "APPROVED";
  unitLocalIds: readonly string[];
  idempotencyKey: string;
};

/**
 * Assigns N units of an item. The placeholder rows appear immediately and the
 * operator moves on; the server replaces them with its own on acknowledgement.
 *
 * A second assign of the same item+date merges into an unsent one rather than
 * queueing behind it — adding two then one more is one assignment of three, and
 * the operator should not pay three round trips for changing their mind. The
 * idempotency key rotates with the payload, or the server would reject the
 * replay as a mismatch.
 */
export const assignItemLocal = (db: AppDb, args: AssignItemArgs): void => {
  db.transaction((tx) => {
    assignItemInTx(tx, args);
  });
};

/** Batch form: every selection commits (or fails) as one local transaction. */
export const assignItemsLocal = (
  db: AppDb,
  argsList: readonly AssignItemArgs[],
): void => {
  if (argsList.length === 0) return;
  db.transaction((tx) => {
    for (const args of argsList) assignItemInTx(tx, args);
  });
};

const assignItemInTx = (tx: Tx, args: AssignItemArgs): void => {
    const attendee = attendeeFor(tx, args.attendeeLocalId);
    if (!attendee) return;

    const createdAt = nowIso();
    tx.insert(assignedItems)
      .values(
        args.unitLocalIds.map((id) => ({
          id,
          attendeeId: attendee.id,
          workspaceId: attendee.workspaceId,
          eventId: attendee.eventId,
          itemId: args.item.id,
          itemName: args.item.name,
          itemCategory: args.item.category,
          itemColor: args.item.color,
          eventDateId: args.eventDateId,
          status: args.optimisticStatus,
          issuedAt: null,
          createdAt,
          pendingOp: "assign" as const,
          deletedLocally: 0,
        })),
      )
      .run();

    const operations = listOperationsForEntity(tx, attendee.id);
    const key = operationKeyFor(
      "ITEM_ASSIGN",
      attendee.id,
      itemGroupScope(args.item.id, args.eventDateId),
    );
    const mergeable = unattempted(operations, "ITEM_ASSIGN", key);

    if (mergeable) {
      const payload = parsePayload<ItemAssignPayload>(mergeable);
      tx.update(outboxOperations)
        .set({
          payloadJson: JSON.stringify({
            ...payload,
            quantity: payload.quantity + args.quantity,
            unitLocalIds: [...payload.unitLocalIds, ...args.unitLocalIds],
          } satisfies ItemAssignPayload),
          idempotencyKey: args.idempotencyKey,
        })
        .where(eq(outboxOperations.id, mergeable.id))
        .run();
    } else {
      appendOperation(tx, {
        type: "ITEM_ASSIGN",
        accountId: attendee.accountId,
        workspaceId: attendee.workspaceId,
        eventId: attendee.eventId,
        entityLocalId: attendee.id,
        entityServerId: attendee.serverId,
        payload: {
          itemId: args.item.id,
          eventDateId: args.eventDateId,
          quantity: args.quantity,
          approvalIntent: args.approvalIntent,
          unitLocalIds: args.unitLocalIds,
        } satisfies ItemAssignPayload,
        baseline: null,
        idempotencyKey: args.idempotencyKey,
        operationKey: keyFor(operations, key, args.idempotencyKey),
      });
    }

    recomputeSyncStatusInTx(tx, attendee.id);
};

export type UnitOperationArgs = {
  attendeeLocalId: string;
  itemId: string;
  eventDateId: string | null;
  unitIds: readonly string[];
  idempotencyKey: string;
};

const ITEM_INTENT = {
  ITEM_REMOVE: "remove",
  ITEM_APPROVE: "approve",
  ITEM_DECLINE: "decline",
  ITEM_REVOKE: "revoke",
  ITEM_ISSUE: "issue",
  ITEM_UNDO_ISSUE: "undoIssue",
} as const;

type UnitOperationType = keyof typeof ITEM_INTENT;

/** The optimistic local shape of each operation, applied before it is sent. */
const optimisticPatch = (type: UnitOperationType, at: string) =>
  ({
    ITEM_REMOVE: { deletedLocally: 1 },
    ITEM_APPROVE: { status: "APPROVED" },
    ITEM_DECLINE: { status: "DECLINED" },
    ITEM_REVOKE: { status: "REVOKED" },
    ITEM_ISSUE: { issuedAt: at },
    ITEM_UNDO_ISSUE: { issuedAt: null },
  })[type];

/**
 * Applies one operation to a set of already-acknowledged units: remove, approve,
 * decline, issue, or undo-issue. The rows flip immediately and the operator
 * moves on.
 *
 * A burst of taps on one row's stepper collapses into a single operation,
 * because the operation key is the grouped row and an unsent operation for it is
 * simply rewritten with the new unit set. That is what keeps "issue three, then
 * four, then two" one send rather than three.
 */
export const applyUnitOperationLocal = (
  db: AppDb,
  type: UnitOperationType,
  args: UnitOperationArgs,
): void => {
  if (args.unitIds.length === 0) return;
  db.transaction((tx) => {
    const attendee = attendeeFor(tx, args.attendeeLocalId);
    if (!attendee) return;

    tx.update(assignedItems)
      .set({
        ...optimisticPatch(type, nowIso()),
        pendingOp: ITEM_INTENT[type],
      })
      .where(inArray(assignedItems.id, [...args.unitIds]))
      .run();

    const operations = listOperationsForEntity(tx, attendee.id);
    const key = operationKeyFor(
      type,
      attendee.id,
      itemGroupScope(args.itemId, args.eventDateId),
    );
    const mergeable = unattempted(operations, type, key);

    if (mergeable) {
      const payload = parsePayload<ItemUnitsPayload>(mergeable);
      const merged = [...new Set([...payload.unitIds, ...args.unitIds])];
      tx.update(outboxOperations)
        .set({
          payloadJson: JSON.stringify({
            unitIds: merged,
          } satisfies ItemUnitsPayload),
          idempotencyKey: args.idempotencyKey,
        })
        .where(eq(outboxOperations.id, mergeable.id))
        .run();
    } else {
      appendOperation(tx, {
        type,
        accountId: attendee.accountId,
        workspaceId: attendee.workspaceId,
        eventId: attendee.eventId,
        entityLocalId: attendee.id,
        entityServerId: attendee.serverId,
        payload: { unitIds: args.unitIds } satisfies ItemUnitsPayload,
        baseline: null,
        idempotencyKey: args.idempotencyKey,
        operationKey: keyFor(operations, key, args.idempotencyKey),
      });
    }

    recomputeSyncStatusInTx(tx, attendee.id);
  });
};

/**
 * Removes units that were assigned on this device and never sent.
 *
 * There is nothing on the server to remove, so this shrinks the queued assign
 * instead of queueing a removal against ids that don't exist yet. Dropping to
 * zero drops the operation entirely — the operator added an item and changed
 * their mind, and the server should never hear about it.
 */
export const cancelUnsentAssignLocal = (
  db: AppDb,
  args: {
    attendeeLocalId: string;
    itemId: string;
    eventDateId: string | null;
    unitLocalIds: readonly string[];
  },
): void => {
  if (args.unitLocalIds.length === 0) return;
  db.transaction((tx) => {
    const dropped = new Set(args.unitLocalIds);
    const key = operationKeyFor(
      "ITEM_ASSIGN",
      args.attendeeLocalId,
      itemGroupScope(args.itemId, args.eventDateId),
    );
    const operations = listOperationsForEntity(tx, args.attendeeLocalId);
    const pending = unattempted(operations, "ITEM_ASSIGN", key);
    if (!pending) return;

    tx.delete(assignedItems)
      .where(inArray(assignedItems.id, [...dropped]))
      .run();

    const payload = parsePayload<ItemAssignPayload>(pending);
    const remaining = payload.unitLocalIds.filter((id) => !dropped.has(id));

    if (remaining.length === 0) {
      tx.delete(outboxOperations)
        .where(eq(outboxOperations.id, pending.id))
        .run();
    } else {
      tx.update(outboxOperations)
        .set({
          payloadJson: JSON.stringify({
            ...payload,
            quantity: remaining.length,
            unitLocalIds: remaining,
          } satisfies ItemAssignPayload),
        })
        .where(eq(outboxOperations.id, pending.id))
        .run();
    }

    recomputeSyncStatusInTx(tx, args.attendeeLocalId);
  });
};
