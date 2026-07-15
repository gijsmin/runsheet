import { asc, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  assignedItems,
  attendeeCustomFieldValues,
  attendeeRemarks,
  attendees,
  checkIns,
  guestlists,
  outboxOperations,
  syncConflicts,
} from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  discardFailedOperation,
  resolveConflictKeepLocal,
  resolveConflictTakeServer,
} from "@/features/attendees/repositories/attendee-conflict-actions";
import {
  createRemarkLocal,
  updateRemarkLocal,
} from "@/features/attendees/repositories/attendee-remark-repository";
import {
  applyPulledAttendees,
  getAttendeeDetail,
  sweepAbsentAttendees,
} from "@/features/attendees/repositories/attendee-repository";
import {
  setAttendeeStatusLocal,
  undoCheckInLocal,
  updateAttendeeLocal,
} from "@/features/attendees/repositories/attendee-write-repository";
import {
  applyUnitOperationLocal,
  assignItemLocal,
} from "@/features/items/repositories/assigned-item-write-repository";
import { makeTestDb } from "@/test/sqlite";
import { unresolvedConflictForEntity } from "./conflict-repository";
import {
  type AttendeeUpdatePayload,
  parseBaseline,
  parsePayload,
} from "./outbox-types";

const scope = (generation: number) => ({
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
  syncGeneration: generation,
  guestlistNamesById: new Map([["gl-1", "VIP"]]),
});

const node = (overrides: Partial<SyncAttendeeNode> = {}): SyncAttendeeNode => ({
  id: "srv-1",
  version: 1,
  deletedAt: null,
  displayNumber: 1,
  displayId: "VIP-1",
  name: "Original",
  email: null,
  status: "APPROVED",
  source: "INTERNAL",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-01T00:00:00.000Z",
  guestlist: { id: "gl-1" },
  eventDates: [],
  customFieldValues: [],
  assignedItems: [],
  checkIns: [],
  ...overrides,
});

const setup = () => {
  const db = makeTestDb();
  db.insert(guestlists)
    .values({
      id: "gl-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      name: "VIP",
      slug: "vip",
      codePrefix: "VIP",
      status: "ACTIVE",
    })
    .run();
  applyPulledAttendees(db, scope(1), [node()]);
  // Local edit while offline.
  updateAttendeeLocal(db, {
    localId: "srv-1",
    patch: { name: "Local Rename" },
    newIdempotencyKey: "idem-1",
  });
  return db;
};

describe("pull-time conflict handling on dirty rows", () => {
  it("records a conflict when the server changed the same field", () => {
    const db = setup();
    // Server renamed too (version bumped).
    applyPulledAttendees(db, scope(2), [
      node({ name: "Server Rename", version: 2 }),
    ]);

    const conflict = unresolvedConflictForEntity(db, "srv-1");
    expect(conflict).not.toBeNull();
    expect(JSON.parse(conflict?.fieldsJson ?? "[]")).toEqual(["name"]);
    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    // Local value preserved, never silently overwritten.
    expect(detail?.name).toBe("Local Rename");
    expect(detail?.syncStatus).toBe("conflict");
  });

  it("rebases the queued edit when the server bumped version without touching it", () => {
    const db = setup();
    // A concurrent check-in bumps version, fields untouched.
    applyPulledAttendees(db, scope(2), [node({ version: 3 })]);

    expect(unresolvedConflictForEntity(db, "srv-1")).toBeNull();
    const [op] = db.select().from(outboxOperations).all();
    expect(op).toBeDefined();
    if (!op) throw new Error("expected op");
    expect(parseBaseline(op)?.baseVersion).toBe(3);
    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    expect(detail?.name).toBe("Local Rename");
    expect(detail?.serverVersion).toBe(3);
  });

  it("preserves fields from every queued immutable update during pull", () => {
    const db = setup();
    db.update(outboxOperations)
      .set({ attemptCount: 1, lastAttemptAt: "2026-07-01T10:00:00.000Z" })
      .run();
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { email: "later@example.test" },
      newIdempotencyKey: "idem-2",
    });

    applyPulledAttendees(db, scope(2), [node({ version: 3 })]);

    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    expect(detail?.name).toBe("Local Rename");
    expect(detail?.email).toBe("later@example.test");
    expect(db.select().from(outboxOperations).all()).toHaveLength(2);
  });

  it("does not auto-requeue a permanently failed update after a server bump", () => {
    const db = setup();
    db.update(outboxOperations)
      .set({ status: "failed", lastErrorCategory: "validation" })
      .run();
    db.update(attendees).set({ syncStatus: "failed" }).run();

    applyPulledAttendees(db, scope(2), [node({ version: 3 })]);

    const [operation] = db.select().from(outboxOperations).all();
    if (!operation) throw new Error("expected failed operation");
    expect(operation?.status).toBe("failed");
    expect(parseBaseline(operation)?.baseVersion).toBe(1);
    expect(getAttendeeDetail(db, "srv-1", scope(1))?.syncStatus).toBe("failed");
  });

  it("keep-local rebases and requeues; take-server adopts and drops the edit", () => {
    const db = setup();
    applyPulledAttendees(db, scope(2), [
      node({ name: "Server Rename", version: 2 }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    if (!conflict) throw new Error("expected conflict");

    // Keep local: edit survives, baseline rebased to the server version.
    resolveConflictKeepLocal(db, conflict);
    expect(unresolvedConflictForEntity(db, "srv-1")).toBeNull();
    const [op] = db.select().from(outboxOperations).all();
    if (!op) throw new Error("expected op");
    expect(op.status).toBe("pending");
    expect(parseBaseline(op)?.baseVersion).toBe(2);
    expect(getAttendeeDetail(db, "srv-1", scope(1))?.syncStatus).toBe(
      "pending",
    );

    // Now produce a second conflict and take the server side.
    applyPulledAttendees(db, scope(3), [
      node({ name: "Server Rename 2", version: 4 }),
    ]);
    const second = unresolvedConflictForEntity(db, "srv-1");
    if (!second) throw new Error("expected second conflict");
    resolveConflictTakeServer(db, second);

    expect(getAttendeeDetail(db, "srv-1", scope(1))?.name).toBe(
      "Server Rename 2",
    );
    expect(db.select().from(outboxOperations).all()).toEqual([]);
    expect(getAttendeeDetail(db, "srv-1", scope(1))?.syncStatus).toBe("synced");
    const conflictRows = db.select().from(syncConflicts).all();
    expect(conflictRows.every((row) => row.resolvedAt !== null)).toBe(true);
  });

  it("flags a remote deletion under pending work as a __deleted__ conflict", () => {
    const db = setup();
    applyPulledAttendees(db, scope(2), [
      node({ deletedAt: "2026-07-03T00:00:00.000Z", version: 2 }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    expect(JSON.parse(conflict?.fieldsJson ?? "[]")).toEqual(["__deleted__"]);
    const [row] = db
      .select()
      .from(attendees)
      .where(eq(attendees.id, "srv-1"))
      .all();
    expect(row?.deletedRemotely).toBe(1);

    // Taking the server side removes the row entirely.
    if (!conflict) throw new Error("expected conflict");
    resolveConflictTakeServer(db, conflict);
    expect(getAttendeeDetail(db, "srv-1", scope(1))).toBeNull();
  });

  it("keep-local on a deletion queues a restore ahead of the edit", () => {
    const db = setup();
    applyPulledAttendees(db, scope(2), [
      node({ deletedAt: "2026-07-03T00:00:00.000Z", version: 2 }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    if (!conflict) throw new Error("expected conflict");

    resolveConflictKeepLocal(db, conflict, {
      restoreIdempotencyKey: "idem-restore",
    });

    expect(unresolvedConflictForEntity(db, "srv-1")).toBeNull();
    const ops = db
      .select()
      .from(outboxOperations)
      .orderBy(asc(outboxOperations.id))
      .all();
    // Dispatch is id-ordered, so the restore must precede the replayed edit.
    expect(ops.map((op) => op.type)).toEqual([
      "ATTENDEE_RESTORE",
      "ATTENDEE_UPDATE",
    ]);
    expect(ops.every((op) => op.status === "pending")).toBe(true);
    const [, update] = ops;
    if (!update) throw new Error("expected update op");
    // Replay continuity: the edit keeps its idempotency key and payload.
    expect(update.idempotencyKey).toBe("idem-1");
    expect(parsePayload<AttendeeUpdatePayload>(update)).toEqual({
      name: "Local Rename",
    });
    expect(parseBaseline(update)?.baseVersion).toBe(2);
    const [row] = db
      .select()
      .from(attendees)
      .where(eq(attendees.id, "srv-1"))
      .all();
    expect(row?.deletedRemotely).toBe(0);
    expect(row?.syncStatus).toBe("pending");
  });

  it("keep-local on a deletion requires an idempotency key", () => {
    const db = setup();
    applyPulledAttendees(db, scope(2), [
      node({ deletedAt: "2026-07-03T00:00:00.000Z", version: 2 }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    if (!conflict) throw new Error("expected conflict");

    expect(() => resolveConflictKeepLocal(db, conflict)).toThrow();
    // Nothing was queued and the conflict is still open.
    expect(unresolvedConflictForEntity(db, "srv-1")).not.toBeNull();
    expect(
      db
        .select()
        .from(outboxOperations)
        .all()
        .map((op) => op.type),
    ).toEqual(["ATTENDEE_UPDATE"]);
  });

  it("a queued restore owns later tombstones and snapshot sweeps", () => {
    const db = setup();
    applyPulledAttendees(db, scope(2), [
      node({ deletedAt: "2026-07-03T00:00:00.000Z", version: 2 }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    if (!conflict) throw new Error("expected conflict");
    resolveConflictKeepLocal(db, conflict, {
      restoreIdempotencyKey: "idem-restore",
    });

    // The server hasn't processed the restore yet: the next incremental pull
    // still carries the tombstone. Re-recording the conflict would block the
    // restore's dispatch forever (conflicts pause the entity's queue).
    applyPulledAttendees(db, scope(3), [
      node({ deletedAt: "2026-07-03T00:00:00.000Z", version: 2 }),
    ]);
    expect(unresolvedConflictForEntity(db, "srv-1")).toBeNull();

    // Same when a full snapshot omits the deleted row entirely.
    sweepAbsentAttendees(db, { eventId: "ev-1", syncGeneration: 4 });
    expect(unresolvedConflictForEntity(db, "srv-1")).toBeNull();
    const [row] = db
      .select()
      .from(attendees)
      .where(eq(attendees.id, "srv-1"))
      .all();
    expect(row?.deletedRemotely).toBe(0);
    expect(
      db
        .select()
        .from(outboxOperations)
        .all()
        .map((op) => op.type)
        .sort(),
    ).toEqual(["ATTENDEE_RESTORE", "ATTENDEE_UPDATE"]);
  });

  it("taking server keeps unrelated edits and the original operation key", () => {
    const db = setup();
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { email: "local@example.test" },
      newIdempotencyKey: "idem-2",
    });
    applyPulledAttendees(db, scope(2), [
      node({ name: "Server Rename", version: 2 }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    if (!conflict) throw new Error("expected conflict");

    resolveConflictTakeServer(db, conflict);

    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    expect(detail?.name).toBe("Server Rename");
    expect(detail?.email).toBe("local@example.test");
    const [operation] = db.select().from(outboxOperations).all();
    if (!operation) throw new Error("expected remaining edit");
    expect(operation.idempotencyKey).toBe("idem-2");
    expect(parsePayload<AttendeeUpdatePayload>(operation)).toEqual({
      email: "local@example.test",
    });
    expect(parseBaseline(operation)?.baseVersion).toBe(2);
  });
});

describe("failed operation recovery", () => {
  it("restores the exact custom-field baseline when discarding an update", () => {
    const db = makeTestDb();
    db.insert(guestlists)
      .values({
        id: "gl-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        name: "VIP",
        slug: "vip",
        codePrefix: "VIP",
        status: "ACTIVE",
      })
      .run();
    applyPulledAttendees(db, scope(1), [
      node({
        customFieldValues: [
          { customField: { id: "cf-1" }, value: "original" },
          { customField: { id: "cf-2" }, value: 7 },
        ],
      }),
    ]);
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: {
        customFieldValues: [
          { customFieldId: "cf-1", value: "changed" },
          { customFieldId: "cf-3", value: true },
        ],
      },
      newIdempotencyKey: "idem-update",
    });
    const [operation] = db.select().from(outboxOperations).all();
    if (!operation) throw new Error("expected update operation");

    discardFailedOperation(db, operation);

    const values = db
      .select()
      .from(attendeeCustomFieldValues)
      .all()
      .map((value) => ({
        id: value.customFieldId,
        value: value.valueJson === null ? null : JSON.parse(value.valueJson),
      }))
      .sort((left, right) => left.id.localeCompare(right.id));
    expect(values).toEqual([
      { id: "cf-1", value: "original" },
      { id: "cf-2", value: 7 },
    ]);
  });

  it("restores the exact check-in when discarding an undo", () => {
    const db = makeTestDb();
    db.insert(guestlists)
      .values({
        id: "gl-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        name: "VIP",
        slug: "vip",
        codePrefix: "VIP",
        status: "ACTIVE",
      })
      .run();
    applyPulledAttendees(db, scope(1), [
      node({
        checkIns: [
          {
            id: "check-in-1",
            eventDate: { id: "date-1" },
            checkedInAt: "2026-07-01T12:34:56.000Z",
            checkedInBy: { firstName: "Door", lastName: "staff" },
          },
        ],
      }),
    ]);
    expect(
      undoCheckInLocal(db, {
        localId: "srv-1",
        eventDateId: "date-1",
        idempotencyKey: "idem-undo",
      }),
    ).toBe("queued");
    const [operation] = db.select().from(outboxOperations).all();
    if (!operation) throw new Error("expected undo operation");

    discardFailedOperation(db, operation);

    expect(db.select().from(checkIns).all()).toEqual([
      expect.objectContaining({
        id: "check-in-1",
        eventDateId: "date-1",
        checkedInAt: "2026-07-01T12:34:56.000Z",
        checkedInByName: "Door staff",
        pending: 0,
      }),
    ]);
  });

  it("restores the pre-decision status and un-marks units when discarding a decision", () => {
    const db = makeTestDb();
    db.insert(guestlists)
      .values({
        id: "gl-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        name: "VIP",
        slug: "vip",
        codePrefix: "VIP",
        status: "ACTIVE",
      })
      .run();
    applyPulledAttendees(db, scope(1), [
      node({
        status: "PENDING",
        assignedItems: [
          {
            id: "u-1",
            status: "PENDING",
            issuedAt: null,
            createdAt: "2026-07-01T00:00:00.000Z",
            eventDate: null,
            item: {
              id: "item-1",
              name: "Day pass",
              category: "PASS",
              color: null,
            },
          },
        ],
      }),
    ]);
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: true,
      idempotencyKey: "idem-approve",
    });
    const [operation] = db.select().from(outboxOperations).all();
    if (!operation) throw new Error("expected decision operation");

    discardFailedOperation(db, operation);

    expect(getAttendeeDetail(db, "srv-1", scope(1))?.status).toBe("PENDING");
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      status: "PENDING",
      pendingOp: null,
    });
  });

  it("rolls item operations back on discard: placeholders vanish, removals and issues revert", () => {
    const db = makeTestDb();
    db.insert(guestlists)
      .values({
        id: "gl-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        name: "VIP",
        slug: "vip",
        codePrefix: "VIP",
        status: "ACTIVE",
      })
      .run();
    applyPulledAttendees(db, scope(1), [
      node({
        assignedItems: [
          {
            id: "u-1",
            status: "APPROVED",
            issuedAt: null,
            createdAt: "2026-07-01T00:00:00.000Z",
            eventDate: null,
            item: {
              id: "item-1",
              name: "Day pass",
              category: "PASS",
              color: null,
            },
          },
        ],
      }),
    ]);
    const item = {
      id: "item-1",
      name: "Day pass",
      category: "PASS",
      color: null,
    };

    // Discarded assign deletes its placeholder units.
    assignItemLocal(db, {
      attendeeLocalId: "srv-1",
      item,
      eventDateId: null,
      quantity: 2,
      approvalIntent: null,
      optimisticStatus: "APPROVED",
      unitLocalIds: ["ph-1", "ph-2"],
      idempotencyKey: "idem-assign",
    });
    const assignOp = db
      .select()
      .from(outboxOperations)
      .where(eq(outboxOperations.type, "ITEM_ASSIGN"))
      .all()[0];
    if (!assignOp) throw new Error("expected assign operation");
    discardFailedOperation(db, assignOp);
    expect(
      db
        .select()
        .from(assignedItems)
        .all()
        .map((unit) => unit.id),
    ).toEqual(["u-1"]);

    // Discarded remove restores the hidden unit.
    applyUnitOperationLocal(db, "ITEM_REMOVE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "idem-remove",
    });
    const removeOp = db
      .select()
      .from(outboxOperations)
      .where(eq(outboxOperations.type, "ITEM_REMOVE"))
      .all()[0];
    if (!removeOp) throw new Error("expected remove operation");
    discardFailedOperation(db, removeOp);
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      id: "u-1",
      deletedLocally: 0,
      pendingOp: null,
    });

    // Discarded issue reverts the unit to unissued.
    applyUnitOperationLocal(db, "ITEM_ISSUE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "idem-issue",
    });
    const issueOp = db
      .select()
      .from(outboxOperations)
      .where(eq(outboxOperations.type, "ITEM_ISSUE"))
      .all()[0];
    if (!issueOp) throw new Error("expected issue operation");
    discardFailedOperation(db, issueOp);
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      id: "u-1",
      issuedAt: null,
      pendingOp: null,
    });

    // Discarded revoke restores the approved unit (revoke's precondition).
    applyUnitOperationLocal(db, "ITEM_REVOKE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "idem-revoke",
    });
    const revokeOp = db
      .select()
      .from(outboxOperations)
      .where(eq(outboxOperations.type, "ITEM_REVOKE"))
      .all()[0];
    if (!revokeOp) throw new Error("expected revoke operation");
    expect(db.select().from(assignedItems).all()[0]?.status).toBe("REVOKED");
    discardFailedOperation(db, revokeOp);
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      id: "u-1",
      status: "APPROVED",
      pendingOp: null,
    });
  });

  it("rolls remarks back on discard: the placeholder vanishes, an edit releases the row", () => {
    const db = makeTestDb();
    db.insert(guestlists)
      .values({
        id: "gl-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        name: "VIP",
        slug: "vip",
        codePrefix: "VIP",
        status: "ACTIVE",
      })
      .run();
    applyPulledAttendees(db, scope(1), [node()]);

    // The composed remark exists only on this device — discard deletes it.
    createRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkLocalId: "rm-local-1",
      body: "Gate 2 only",
      idempotencyKey: "idem-remark-create",
    });
    const createOp = db
      .select()
      .from(outboxOperations)
      .where(eq(outboxOperations.type, "REMARK_CREATE"))
      .all()[0];
    if (!createOp) throw new Error("expected remark create operation");
    discardFailedOperation(db, createOp);
    expect(db.select().from(attendeeRemarks).all()).toEqual([]);

    // Discarding an edit releases the row; the next pull, no longer blocked
    // by pendingOp, restores the server's body.
    db.insert(attendeeRemarks)
      .values({
        id: "rm-srv-1",
        attendeeId: "srv-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        body: "Original body",
        createdByName: "Door Crew",
        createdByTitle: null,
        createdAt: "2026-07-01T00:00:00.000Z",
        updatedAt: "2026-07-01T00:00:00.000Z",
        pendingOp: null,
      })
      .run();
    updateRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkId: "rm-srv-1",
      body: "Edited body",
      idempotencyKey: "idem-remark-update",
    });
    const updateOp = db
      .select()
      .from(outboxOperations)
      .where(eq(outboxOperations.type, "REMARK_UPDATE"))
      .all()[0];
    if (!updateOp) throw new Error("expected remark update operation");
    discardFailedOperation(db, updateOp);
    expect(db.select().from(attendeeRemarks).all()[0]).toMatchObject({
      id: "rm-srv-1",
      body: "Edited body",
      pendingOp: null,
    });
  });
});
