import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import type { AppDb } from "@/db/client";
import {
  attendeeRelations,
  attendeeRemarks,
  attendees,
  checkIns,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import {
  appendOperation,
  listOperationsForEntity,
} from "@/sync/outbox-repository";
import type {
  OutboxRow,
  RemarkCreatePayload,
  RemarkUpdatePayload,
} from "@/sync/outbox-types";
import { operationKeyFor, parsePayload } from "@/sync/outbox-types";
import type {
  SyncAttendeeNode,
  SyncRelatedAttendeeNode,
  SyncRemarkNode,
} from "../attendee.types";
import { recomputeSyncStatusInTx } from "./attendee-write-repository";

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];
export type AttendeeChildScope = { workspaceId: string; eventId: string };

const authorName = (
  author: { firstName: string | null; lastName: string | null } | null,
): string | null => {
  if (!author) return null;
  const name = [author.firstName, author.lastName]
    .filter((part): part is string => part !== null && part.length > 0)
    .join(" ");
  return name.length > 0 ? name : null;
};

const toRemarkRow = (
  scope: AttendeeChildScope,
  attendeeLocalId: string,
  node: SyncRemarkNode,
) => ({
  id: node.id,
  attendeeId: attendeeLocalId,
  workspaceId: scope.workspaceId,
  eventId: scope.eventId,
  body: node.body,
  createdByName: authorName(node.createdBy),
  createdByTitle: node.createdByTitle,
  createdAt: node.createdAt,
  updatedAt: node.updatedAt,
  pendingOp: null,
});

/**
 * Adopts the server's remark rows for a batch of attendees — the same contract
 * as `mergeAssignedItems`: `undefined` means the field wasn't requested and
 * nothing is touched; rows carrying a `pendingOp` (a compose or edit not yet
 * acknowledged) survive the replace.
 */
export const mergeAttendeeRemarks = (
  tx: Tx,
  scope: AttendeeChildScope,
  rows: readonly { localId: string; node: SyncAttendeeNode }[],
): void => {
  const known = rows.filter((row) => row.node.remarks !== undefined);
  if (known.length === 0) return;

  tx.delete(attendeeRemarks)
    .where(
      and(
        inArray(
          attendeeRemarks.attendeeId,
          known.map((row) => row.localId),
        ),
        isNull(attendeeRemarks.pendingOp),
      ),
    )
    .run();

  const values = known.flatMap(({ localId, node }) =>
    (node.remarks ?? []).map((remark) => toRemarkRow(scope, localId, remark)),
  );
  if (values.length === 0) return;
  // A remark still carrying local intent keeps its optimistic state.
  tx.insert(attendeeRemarks).values(values).onConflictDoNothing().run();
};

/** Wholesale replace — relations are read-only on the device, no intent to protect. */
export const mergeAttendeeRelations = (
  tx: Tx,
  scope: AttendeeChildScope,
  rows: readonly { localId: string; node: SyncAttendeeNode }[],
): void => {
  const known = rows.filter((row) => row.node.relatedAttendees !== undefined);
  if (known.length === 0) return;

  tx.delete(attendeeRelations)
    .where(
      inArray(
        attendeeRelations.attendeeId,
        known.map((row) => row.localId),
      ),
    )
    .run();

  const values = known.flatMap(({ localId, node }) =>
    (node.relatedAttendees ?? []).map((relation: SyncRelatedAttendeeNode) => ({
      attendeeId: localId,
      relatedAttendeeServerId: relation.attendee.id,
      relationType: relation.relationType,
      workspaceId: scope.workspaceId,
      eventId: scope.eventId,
    })),
  );
  if (values.length === 0) return;
  tx.insert(attendeeRelations).values(values).onConflictDoNothing().run();
};

/**
 * Stale internal notes under a revoked permission are a leak, so — unlike
 * items, whose local rows are merely left alone — losing the view permission
 * actively clears the event's local copies.
 */
export const evictEventRemarks = (db: AppDb, eventId: string): void => {
  db.delete(attendeeRemarks).where(eq(attendeeRemarks.eventId, eventId)).run();
};

export const evictEventRelations = (db: AppDb, eventId: string): void => {
  db.delete(attendeeRelations)
    .where(eq(attendeeRelations.eventId, eventId))
    .run();
};

export type RemarkRowModel = {
  id: string;
  body: string;
  createdByName: string | null;
  createdByTitle: string | null;
  createdAt: string;
  updatedAt: string;
  /** A compose/edit not yet acknowledged; edit is disabled until it is. */
  pendingOp: "create" | "update" | null;
};

/** An attendee's remarks, newest first. */
export const listAttendeeRemarks = (
  db: AppDb,
  attendeeLocalId: string,
  scope: AttendeeChildScope,
): readonly RemarkRowModel[] =>
  db
    .select()
    .from(attendeeRemarks)
    .where(
      and(
        eq(attendeeRemarks.attendeeId, attendeeLocalId),
        eq(attendeeRemarks.workspaceId, scope.workspaceId),
        eq(attendeeRemarks.eventId, scope.eventId),
      ),
    )
    .orderBy(desc(attendeeRemarks.createdAt), desc(attendeeRemarks.id))
    .all()
    .map((row) => ({
      id: row.id,
      body: row.body,
      createdByName: row.createdByName,
      createdByTitle: row.createdByTitle,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      pendingOp: row.pendingOp,
    }));

export type RelatedAttendeeRowModel = {
  /** The counterpart's LOCAL id — ready for navigation. */
  localId: string;
  name: string;
  displayId: string | null;
  guestlistId: string;
  guestlistName: string | null;
  guestlistColor: string | null;
  status: string;
  relationType: string | null;
  /** Dates with an active check-in (`""` = the date-less event check-in). */
  checkedInDateIds: readonly string[];
};

/**
 * Related attendees joined against the locally-synced counterpart rows. A
 * counterpart the device doesn't have (removed remotely, never synced) simply
 * doesn't appear — the join is the tombstone handling.
 */
export const listRelatedAttendees = (
  db: AppDb,
  attendeeLocalId: string,
  scope: AttendeeChildScope,
): readonly RelatedAttendeeRowModel[] => {
  const rows = db
    .select({
      relationType: attendeeRelations.relationType,
      localId: attendees.id,
      name: attendees.name,
      displayId: attendees.displayId,
      guestlistId: attendees.guestlistId,
      guestlistName: guestlists.name,
      guestlistColor: guestlists.color,
      status: attendees.status,
    })
    .from(attendeeRelations)
    .innerJoin(
      attendees,
      and(
        eq(attendees.serverId, attendeeRelations.relatedAttendeeServerId),
        eq(attendees.workspaceId, scope.workspaceId),
        eq(attendees.eventId, scope.eventId),
      ),
    )
    .leftJoin(
      guestlists,
      and(
        eq(guestlists.id, attendees.guestlistId),
        eq(guestlists.workspaceId, scope.workspaceId),
        eq(guestlists.eventId, scope.eventId),
      ),
    )
    .where(
      and(
        eq(attendeeRelations.attendeeId, attendeeLocalId),
        eq(attendeeRelations.workspaceId, scope.workspaceId),
        eq(attendeeRelations.eventId, scope.eventId),
      ),
    )
    .orderBy(attendees.name, attendees.id)
    .all();
  if (rows.length === 0) return [];

  const checkedInDates = new Map<string, string[]>();
  for (const checkIn of db
    .select({
      attendeeId: checkIns.attendeeId,
      eventDateId: checkIns.eventDateId,
    })
    .from(checkIns)
    .where(
      and(
        inArray(
          checkIns.attendeeId,
          rows.map((row) => row.localId),
        ),
        eq(checkIns.workspaceId, scope.workspaceId),
        eq(checkIns.eventId, scope.eventId),
      ),
    )
    .all()) {
    const dates = checkedInDates.get(checkIn.attendeeId) ?? [];
    dates.push(checkIn.eventDateId);
    checkedInDates.set(checkIn.attendeeId, dates);
  }
  return rows.map((row) => ({
    ...row,
    checkedInDateIds: checkedInDates.get(row.localId) ?? [],
  }));
};

const attendeeFor = (tx: Tx, localId: string) =>
  tx.select().from(attendees).where(eq(attendees.id, localId)).all()[0] ?? null;

/**
 * Composes a remark: the placeholder row appears immediately (author fields
 * come back with the ack — the row shows body-only until then) and a durable
 * REMARK_CREATE ships it. The create carries the operation's idempotency key,
 * so an ambiguous network failure never yields a duplicate remark.
 */
export const createRemarkLocal = (
  db: AppDb,
  args: {
    attendeeLocalId: string;
    remarkLocalId: string;
    body: string;
    idempotencyKey: string;
  },
): void => {
  db.transaction((tx) => {
    const attendee = attendeeFor(tx, args.attendeeLocalId);
    if (!attendee) return;

    const now = new Date().toISOString();
    tx.insert(attendeeRemarks)
      .values({
        id: args.remarkLocalId,
        attendeeId: attendee.id,
        workspaceId: attendee.workspaceId,
        eventId: attendee.eventId,
        body: args.body,
        createdByName: null,
        createdByTitle: null,
        createdAt: now,
        updatedAt: now,
        pendingOp: "create",
      })
      .run();

    appendOperation(tx, {
      type: "REMARK_CREATE",
      accountId: attendee.accountId,
      workspaceId: attendee.workspaceId,
      eventId: attendee.eventId,
      entityLocalId: attendee.id,
      entityServerId: attendee.serverId,
      payload: {
        remarkLocalId: args.remarkLocalId,
        body: args.body,
      } satisfies RemarkCreatePayload,
      baseline: null,
      idempotencyKey: args.idempotencyKey,
      operationKey: operationKeyFor(
        "REMARK_CREATE",
        attendee.id,
        args.remarkLocalId,
      ),
    });
    recomputeSyncStatusInTx(tx, attendee.id);
  });
};

export type UpdateRemarkResult = "queued" | "coalesced" | "not-editable";

/**
 * Edits a remark body. An edit to a remark whose own create has never been
 * attempted folds into that create (one send, rotated idempotency key). A
 * synced remark queues a REMARK_UPDATE targeting its server id. A remark whose
 * create is in flight is not editable yet — its server id doesn't exist and
 * the create's payload is frozen; the caller shows "updates after it syncs".
 */
export const updateRemarkLocal = (
  db: AppDb,
  args: {
    attendeeLocalId: string;
    remarkId: string;
    body: string;
    idempotencyKey: string;
  },
): UpdateRemarkResult => {
  return db.transaction((tx) => {
    const attendee = attendeeFor(tx, args.attendeeLocalId);
    if (!attendee) return "not-editable";
    const remark = tx
      .select()
      .from(attendeeRemarks)
      .where(eq(attendeeRemarks.id, args.remarkId))
      .all()[0];
    if (!remark) return "not-editable";

    const now = new Date().toISOString();
    const operations = listOperationsForEntity(tx, attendee.id);

    if (remark.pendingOp === "create") {
      const create = operations.find(
        (operation): operation is OutboxRow =>
          operation.type === "REMARK_CREATE" &&
          operation.status === "pending" &&
          operation.attemptCount === 0 &&
          operation.lastAttemptAt === null &&
          parsePayload<RemarkCreatePayload>(operation).remarkLocalId ===
            remark.id,
      );
      if (!create) return "not-editable";
      tx.update(attendeeRemarks)
        .set({ body: args.body, updatedAt: now })
        .where(eq(attendeeRemarks.id, remark.id))
        .run();
      // The payload changed, so the idempotency key rotates with it — the
      // server would reject a replay hashing differently under the old key.
      tx.update(outboxOperations)
        .set({
          payloadJson: JSON.stringify({
            remarkLocalId: remark.id,
            body: args.body,
          } satisfies RemarkCreatePayload),
          idempotencyKey: args.idempotencyKey,
        })
        .where(eq(outboxOperations.id, create.id))
        .run();
      return "coalesced";
    }

    tx.update(attendeeRemarks)
      .set({ body: args.body, updatedAt: now, pendingOp: "update" })
      .where(eq(attendeeRemarks.id, remark.id))
      .run();
    appendOperation(tx, {
      type: "REMARK_UPDATE",
      accountId: attendee.accountId,
      workspaceId: attendee.workspaceId,
      eventId: attendee.eventId,
      entityLocalId: attendee.id,
      entityServerId: attendee.serverId,
      payload: {
        remarkServerId: remark.id,
        body: args.body,
      } satisfies RemarkUpdatePayload,
      baseline: null,
      idempotencyKey: args.idempotencyKey,
      operationKey: operationKeyFor("REMARK_UPDATE", attendee.id, remark.id),
    });
    recomputeSyncStatusInTx(tx, attendee.id);
    return "queued";
  });
};
