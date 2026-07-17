import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ensureAccountIsolation } from "@/db/maintenance";
import {
  assignedItems,
  attendeeRemarks,
  attendees,
  checkIns,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import { resolveConflictKeepLocal } from "@/features/attendees/repositories/attendee-conflict-actions";
import { createRemarkLocal } from "@/features/attendees/repositories/attendee-remark-repository";
import { applyPulledAttendees } from "@/features/attendees/repositories/attendee-repository";
import {
  checkInLocal,
  createAttendeeLocal,
  setAttendeeStatusLocal,
  undoCheckInLocal,
  updateAttendeeLocal,
} from "@/features/attendees/repositories/attendee-write-repository";
import { applyUnitOperationLocal } from "@/features/items/repositories/assigned-item-write-repository";
import { AppError } from "@/lib/app-error";
import { makeTestDb } from "@/test/sqlite";
import { MAX_DELIVERY_ATTEMPTS } from "./backoff";
import {
  markConflictResolved,
  recordConflict,
  unresolvedConflictForEntity,
} from "./conflict-repository";
import type { OutboxOperationType } from "./outbox-types";
import { runPush } from "./push-runner";
import type { PushTransport } from "./push-transport.types";
import { getSyncStatus, updateSyncStatus } from "./sync-status-store";

vi.stubGlobal("__DEV__", false);

const scope = {
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
};

const serverNode = (
  id: string,
  overrides: Partial<SyncAttendeeNode> = {},
): SyncAttendeeNode => ({
  id,
  version: 2,
  deletedAt: null,
  displayNumber: 42,
  displayId: "VIP-42",
  name: "Ada Lovelace",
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

const okTransport = (
  overrides: Partial<PushTransport> = {},
): PushTransport => ({
  createAttendee: vi.fn(async () => serverNode("srv-new")),
  updateAttendee: vi.fn(async () => serverNode("srv-new", { version: 3 })),
  restoreAttendee: vi.fn(async () => serverNode("srv-new", { version: 3 })),
  approveAttendee: vi.fn(async () =>
    serverNode("srv-new", { status: "APPROVED", version: 3 }),
  ),
  declineAttendee: vi.fn(async () =>
    serverNode("srv-new", { status: "DECLINED", version: 3 }),
  ),
  checkIn: vi.fn(async ({ eventDateId }) =>
    serverNode("srv-new", {
      checkIns: [
        {
          id: "srv-checkin-1",
          checkedInAt: "2026-07-01T10:00:00.000Z",
          eventDate: eventDateId ? { id: eventDateId } : null,
          checkedInBy: { firstName: "Door", lastName: "Crew" },
        },
      ],
    }),
  ),
  undoCheckIn: vi.fn(async () => serverNode("srv-new")),
  assignItem: vi.fn(async () => serverNode("srv-new", { version: 3 })),
  removeAssignedItem: vi.fn(async () => serverNode("srv-new", { version: 3 })),
  approveAssignedItems: vi.fn(async () =>
    serverNode("srv-new", { version: 3 }),
  ),
  declineAssignedItems: vi.fn(async () =>
    serverNode("srv-new", { version: 3 }),
  ),
  revokeAssignedItems: vi.fn(async () => serverNode("srv-new", { version: 3 })),
  issueAssignedItems: vi.fn(async () => serverNode("srv-new", { version: 3 })),
  undoIssueAssignedItems: vi.fn(async () =>
    serverNode("srv-new", { version: 3 }),
  ),
  createAttendeeRemark: vi.fn(async () =>
    serverNode("srv-new", { version: 3 }),
  ),
  updateAttendeeRemark: vi.fn(async () =>
    serverNode("srv-new", { version: 3 }),
  ),
  ...overrides,
});

const createLocal = (db: ReturnType<typeof makeTestDb>) =>
  createAttendeeLocal(db, {
    localId: "local-1",
    idempotencyKey: "idem-create",
    ...scope,
    input: {
      guestlistId: "gl-1",
      name: "Ada Lovelace",
      eventDateIds: [],
      customFieldValues: [],
    },
  });

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("runPush", () => {
  it("quarantines an operation whose required server id is missing", async () => {
    const db = makeTestDb();
    createLocal(db);
    db.update(outboxOperations)
      .set({
        type: "ATTENDEE_UPDATE",
        operationKey: "ATTENDEE_UPDATE:local-1",
        payloadJson: JSON.stringify({ name: "Ada L." }),
        baselineJson: JSON.stringify({
          baseVersion: null,
          fields: { name: "Ada Lovelace" },
        }),
      })
      .run();
    const transport = okTransport();

    await runPush(db, transport, scope);

    expect(transport.updateAttendee).not.toHaveBeenCalled();
    expect(db.select().from(outboxOperations).all()[0]).toMatchObject({
      status: "needs_review",
      lastErrorCategory: "localDbFailure",
    });
  });

  it("does not acknowledge an old response into a newly signed-in account", async () => {
    const db = makeTestDb();
    ensureAccountIsolation(db, "user-1");
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi.fn(async () => {
        ensureAccountIsolation(db, "user-2");
        createAttendeeLocal(db, {
          localId: "local-1",
          idempotencyKey: "new-account-create",
          accountId: "user-2",
          workspaceId: "ws-1",
          eventId: "ev-1",
          input: {
            guestlistId: "gl-1",
            name: "New account",
            eventDateIds: [],
            customFieldValues: [],
          },
        });
        return serverNode("old-account-server-id");
      }),
    });

    await runPush(db, transport, scope);

    expect(db.select().from(attendees).all()).toEqual([
      expect.objectContaining({
        accountId: "user-2",
        name: "New account",
        serverId: null,
      }),
    ]);
    expect(db.select().from(outboxOperations).all()).toEqual([
      expect.objectContaining({
        accountId: "user-2",
        entityServerId: null,
        status: "pending",
      }),
    ]);
  });

  it("resends an operation stuck inflight from a killed process", async () => {
    const db = makeTestDb();
    createLocal(db);
    // A crash mid-dispatch leaves the row inflight; a fresh runner owns it.
    db.update(outboxOperations).set({ status: "inflight" }).run();
    const transport = okTransport();

    const summary = await runPush(db, transport, scope);

    expect(summary.acked).toBe(1);
    expect(transport.createAttendee).toHaveBeenCalledTimes(1);
  });

  it("acks a create: fills server ids, retargets queued follow-ups, preserves later edits", async () => {
    const db = makeTestDb();
    createLocal(db);
    // Follow-up edit queued behind the unsynced create coalesces into it,
    // so force a separate op by marking the create inflight first… instead,
    // queue a check-in behind the create (different type, never coalesced).
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });

    const transport = okTransport();
    const summary = await runPush(db, transport, scope);

    expect(summary.acked).toBe(2);
    const [row] = db
      .select()
      .from(attendees)
      .where(eq(attendees.id, "local-1"))
      .all();
    expect(row?.serverId).toBe("srv-new");
    expect(row?.displayId).toBe("VIP-42");
    expect(row?.syncStatus).toBe("synced");
    // Local primary key never rewritten.
    expect(row?.id).toBe("local-1");

    // The check-in dispatched with the acked server id.
    expect(transport.checkIn).toHaveBeenCalledWith(
      expect.objectContaining({ attendeeServerId: "srv-new" }),
    );
    // Local pending check-in became the confirmed server row.
    const checkInRows = db.select().from(checkIns).all();
    expect(checkInRows).toEqual([
      expect.objectContaining({ id: "srv-checkin-1", pending: 0 }),
    ]);
  });

  it("drains only the selected event while workspace sync may drain all events", async () => {
    const db = makeTestDb();
    createLocal(db);
    createAttendeeLocal(db, {
      localId: "local-2",
      idempotencyKey: "idem-create-2",
      accountId: scope.accountId,
      workspaceId: scope.workspaceId,
      eventId: "ev-2",
      input: {
        guestlistId: "gl-2",
        name: "Second event",
        eventDateIds: [],
        customFieldValues: [],
      },
    });
    const transport = okTransport({
      createAttendee: vi.fn(async ({ input }) => serverNode(input.name)),
    });

    await runPush(db, transport, scope);
    expect(db.select().from(outboxOperations).all()).toEqual([
      expect.objectContaining({ eventId: "ev-2" }),
    ]);

    await runPush(db, transport, { ...scope, eventId: null });
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("replays are safe: retryable failure then success acks exactly once", async () => {
    const db = makeTestDb();
    createLocal(db);

    const failing = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValueOnce(
          new AppError({ category: "timeout", message: "timeout" }),
        )
        .mockResolvedValue(serverNode("srv-new")),
    });

    const first = await runPush(db, failing, scope);
    expect(first.acked).toBe(0);
    const [pendingOp] = db.select().from(outboxOperations).all();
    expect(pendingOp?.status).toBe("pending");
    expect(pendingOp?.attemptCount).toBe(1);
    expect(pendingOp?.nextAttemptAt).not.toBeNull();

    // Clear the backoff (connectivity-restore path) and retry.
    db.update(outboxOperations).set({ nextAttemptAt: null }).run();
    const second = await runPush(db, failing, scope);
    expect(second.acked).toBe(1);
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("replays an ambiguous create unchanged before sending a later edit", async () => {
    const db = makeTestDb();
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValueOnce(
          new AppError({ category: "timeout", message: "response lost" }),
        )
        .mockResolvedValue(serverNode("srv-new")),
      updateAttendee: vi.fn(async () =>
        serverNode("srv-new", { version: 3, name: "Ada after send" }),
      ),
    });

    await runPush(db, transport, scope);
    updateAttendeeLocal(db, {
      localId: "local-1",
      patch: { name: "Ada after send" },
      newIdempotencyKey: "idem-update",
    });
    db.update(outboxOperations).set({ nextAttemptAt: null }).run();

    expect((await runPush(db, transport, scope)).acked).toBe(2);
    expect(transport.createAttendee).toHaveBeenCalledTimes(2);
    expect(transport.createAttendee).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ clientOperationId: "idem-create" }),
    );
    expect(transport.createAttendee).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ clientOperationId: "idem-create" }),
    );
    expect(transport.updateAttendee).toHaveBeenCalledWith(
      expect.objectContaining({
        attendeeServerId: "srv-new",
        clientOperationId: "idem-update",
        expectedVersion: 2,
        input: { name: "Ada after send" },
      }),
    );
    expect(db.select().from(attendees).all()).toEqual([
      expect.objectContaining({
        id: "local-1",
        serverId: "srv-new",
        name: "Ada after send",
      }),
    ]);
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("rebases a later edit after replaying an ambiguous update", async () => {
    const db = makeTestDb();
    ensureAccountIsolation(db, scope.accountId);
    db.insert(attendees)
      .values({
        id: "srv-1",
        serverId: "srv-1",
        ...scope,
        guestlistId: "gl-1",
        name: "Original Name",
        email: null,
        status: "APPROVED",
        searchText: "original name",
        serverVersion: 5,
        localUpdatedAt: "2026-07-01T00:00:00.000Z",
      })
      .run();
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { name: "First edit" },
      newIdempotencyKey: "idem-update-a",
    });

    const transport = okTransport({
      updateAttendee: vi
        .fn()
        .mockRejectedValueOnce(
          new AppError({ category: "timeout", message: "response lost" }),
        )
        .mockResolvedValueOnce(
          serverNode("srv-1", { version: 6, name: "First edit" }),
        )
        .mockResolvedValueOnce(
          serverNode("srv-1", {
            version: 7,
            name: "First edit",
            email: "later@example.com",
          }),
        ),
    });

    await runPush(db, transport, scope);
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { email: "later@example.com" },
      newIdempotencyKey: "idem-update-b",
    });
    db.update(outboxOperations).set({ nextAttemptAt: null }).run();

    expect((await runPush(db, transport, scope)).acked).toBe(2);
    expect(transport.updateAttendee).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        clientOperationId: "idem-update-a",
        expectedVersion: 5,
      }),
    );
    expect(transport.updateAttendee).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        clientOperationId: "idem-update-a",
        expectedVersion: 5,
      }),
    );
    expect(transport.updateAttendee).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        clientOperationId: "idem-update-b",
        expectedVersion: 6,
      }),
    );
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("pauses the queue on auth failure without consuming attempts", async () => {
    const db = makeTestDb();
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "unauthenticated", message: "expired" }),
        ),
    });

    const summary = await runPush(db, transport, scope);
    expect(summary.paused).toBe(true);
    const [op] = db.select().from(outboxOperations).all();
    expect(op?.status).toBe("pending");
    expect(op?.attemptCount).toBe(0);
  });

  it("stops before a later edit after a success-equivalent check-in", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport(), scope); // ack the create first
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });
    updateAttendeeLocal(db, {
      localId: "local-1",
      patch: { name: "Ada after check-in" },
      newIdempotencyKey: "idem-update",
    });

    const transport = okTransport({
      checkIn: vi.fn().mockRejectedValue(
        new AppError({
          category: "conflict",
          message: "already",
          details: { reason: "ALREADY_CHECKED_IN" },
        }),
      ),
      updateAttendee: vi.fn(async () =>
        serverNode("srv-new", { version: 4, name: "Ada after check-in" }),
      ),
    });
    const summary = await runPush(db, transport, scope);
    expect(summary.acked).toBe(1);
    // Stopping is only half of it — the queued edit behind this one must not be
    // stranded, so the coordinator is told to come back after its pull.
    expect(summary.stoppedEarly).toBe(true);
    expect(transport.updateAttendee).not.toHaveBeenCalled();
    const rows = db.select().from(checkIns).all();
    expect(rows).toEqual([expect.objectContaining({ pending: 0 })]);
    const pendingOperations = db.select().from(outboxOperations).all();
    expect(pendingOperations).toEqual([
      expect.objectContaining({
        type: "ATTENDEE_UPDATE",
        status: "pending",
      }),
    ]);

    const [updateOperation] = pendingOperations;
    if (!updateOperation) throw new Error("expected pending update");
    recordConflict(db, {
      ...scope,
      entityLocalId: "local-1",
      fields: ["name"],
      serverSnapshot: { name: "Remote name" },
      localSnapshot: { name: "Ada after check-in" },
      outboxOperationIds: [updateOperation.id],
    });

    expect(await runPush(db, transport, scope)).toEqual({
      acked: 0,
      paused: false,
      stoppedEarly: false,
    });
    expect(transport.updateAttendee).not.toHaveBeenCalled();

    const conflict = unresolvedConflictForEntity(db, "local-1");
    if (!conflict) throw new Error("expected unresolved conflict");
    markConflictResolved(db, conflict.id, "kept_local");
    expect(await runPush(db, transport, scope)).toEqual({
      acked: 1,
      paused: false,
      stoppedEarly: false,
    });
    expect(transport.updateAttendee).toHaveBeenCalledOnce();
  });

  it("never auto-acks an undo or an unrecognized conflict", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport(), scope);
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });
    await runPush(db, okTransport(), scope);
    undoCheckInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      idempotencyKey: "idem-undo",
    });

    const transport = okTransport({
      undoCheckIn: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "conflict", message: "conflict" }),
        ),
    });
    const summary = await runPush(db, transport, scope);

    expect(summary.acked).toBe(0);
    const [operation] = db.select().from(outboxOperations).all();
    expect(operation?.status).toBe("needs_review");
  });

  it("marks a validation failure permanent and flags the attendee", async () => {
    const db = makeTestDb();
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "validation", message: "bad input" }),
        ),
    });

    await runPush(db, transport, scope);
    const [op] = db.select().from(outboxOperations).all();
    expect(op?.status).toBe("failed");
    const [row] = db.select().from(attendees).all();
    expect(row?.syncStatus).toBe("failed");
  });

  it("quarantines corrupt outbox payloads for explicit review", async () => {
    const db = makeTestDb();
    createLocal(db);
    db.update(outboxOperations).set({ payloadJson: "{invalid" }).run();
    const transport = okTransport();

    await runPush(db, transport, scope);

    expect(transport.createAttendee).not.toHaveBeenCalled();
    expect(db.select().from(outboxOperations).all()[0]?.status).toBe(
      "needs_review",
    );
  });

  it("quarantines an operation type this build doesn't know", async () => {
    const db = makeTestDb();
    createLocal(db);
    // Simulates an app rollback: a newer build queued a type this one lacks.
    db.update(outboxOperations)
      .set({ type: "ITEM_TELEPORT" as unknown as OutboxOperationType })
      .run();
    const transport = okTransport();

    await runPush(db, transport, scope);

    expect(transport.createAttendee).not.toHaveBeenCalled();
    expect(db.select().from(outboxOperations).all()[0]?.status).toBe(
      "needs_review",
    );
  });

  it("blocks operations behind a failed create and dispatches nothing for them", async () => {
    const db = makeTestDb();
    createLocal(db);
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "forbidden", message: "no access" }),
        ),
    });

    await runPush(db, transport, scope);
    expect(transport.checkIn).not.toHaveBeenCalled();
    const ops = db.select().from(outboxOperations).all();
    expect(ops.map((op) => op.status).sort()).toEqual(["failed", "pending"]);
  });

  it("dispatches a queued restore before the kept edit and rebases it", async () => {
    const db = makeTestDb();
    db.insert(guestlists)
      .values({
        id: "gl-1",
        workspaceId: scope.workspaceId,
        eventId: scope.eventId,
        name: "VIP",
        slug: "vip",
        codePrefix: "VIP",
        status: "ACTIVE",
      })
      .run();
    const pullScope = {
      ...scope,
      syncGeneration: 1,
      guestlistNamesById: new Map([["gl-1", "VIP"]]),
    };
    applyPulledAttendees(db, pullScope, [serverNode("srv-1", { version: 1 })]);
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { name: "Local Rename" },
      newIdempotencyKey: "idem-edit",
    });
    applyPulledAttendees(db, { ...pullScope, syncGeneration: 2 }, [
      serverNode("srv-1", {
        deletedAt: "2026-07-03T00:00:00.000Z",
        version: 2,
      }),
    ]);
    const conflict = unresolvedConflictForEntity(db, "srv-1");
    if (!conflict) throw new Error("expected conflict");
    resolveConflictKeepLocal(db, conflict, {
      restoreIdempotencyKey: "idem-restore",
    });

    const calls: string[] = [];
    const transport = okTransport({
      restoreAttendee: vi.fn(async () => {
        calls.push("restore");
        return serverNode("srv-1", { version: 5 });
      }),
      updateAttendee: vi.fn(async () => {
        calls.push("update");
        return serverNode("srv-1", { version: 6, name: "Local Rename" });
      }),
    });

    await runPush(db, transport, scope);

    expect(calls).toEqual(["restore", "update"]);
    // The restore's ack rebased the edit onto the post-restore version.
    expect(transport.updateAttendee).toHaveBeenCalledWith(
      expect.objectContaining({
        attendeeServerId: "srv-1",
        expectedVersion: 5,
      }),
    );
    expect(db.select().from(outboxOperations).all()).toEqual([]);
    expect(
      db.select().from(attendees).where(eq(attendees.id, "srv-1")).all()[0]
        ?.syncStatus,
    ).toBe("synced");
  });

  it("sends the baseline version as expectedVersion on updates", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport(), scope);
    updateAttendeeLocal(db, {
      localId: "local-1",
      patch: { name: "Ada L." },
      newIdempotencyKey: "idem-update",
    });

    const transport = okTransport();
    await runPush(db, transport, scope);
    expect(transport.updateAttendee).toHaveBeenCalledWith(
      expect.objectContaining({
        attendeeServerId: "srv-new",
        expectedVersion: 2,
        input: { name: "Ada L." },
      }),
    );
  });

  it("marks unsent changes as blocked while a send keeps failing, and clears it on the ack", async () => {
    const db = makeTestDb();
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValueOnce(
          new AppError({ category: "poorConnection", message: "flaky" }),
        )
        .mockResolvedValue(serverNode("srv-new")),
    });

    updateSyncStatus({ apiReachable: true });
    await runPush(db, transport, scope);
    expect(getSyncStatus().apiReachable).toBe(false);

    db.update(outboxOperations).set({ nextAttemptAt: null }).run();
    await runPush(db, transport, scope);
    expect(getSyncStatus().apiReachable).toBe(true);
  });

  it("gives up on a server that keeps rejecting a deliverable send", async () => {
    const db = makeTestDb();
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "serverFailure", message: "boom" }),
        ),
    });

    // runPush breaks out after a retryable failure, so drive one attempt at a
    // time — exactly what the backoff schedule does in the field.
    for (let attempt = 0; attempt < MAX_DELIVERY_ATTEMPTS; attempt += 1) {
      db.update(outboxOperations).set({ nextAttemptAt: null }).run();
      await runPush(db, transport, scope);
    }

    const [op] = db.select().from(outboxOperations).all();
    expect(op?.attemptCount).toBe(MAX_DELIVERY_ATTEMPTS);
    expect(op?.status).toBe("failed");
    expect(db.select().from(attendees).all()[0]?.syncStatus).toBe("failed");
  });

  it("never gives up on a connectivity failure — a shift offline keeps its queue", async () => {
    const db = makeTestDb();
    createLocal(db);
    const transport = okTransport({
      createAttendee: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "offline", message: "no network" }),
        ),
    });

    for (let attempt = 0; attempt < MAX_DELIVERY_ATTEMPTS * 2; attempt += 1) {
      db.update(outboxOperations).set({ nextAttemptAt: null }).run();
      await runPush(db, transport, scope);
    }

    const [op] = db.select().from(outboxOperations).all();
    expect(op?.status).toBe("pending");
    expect(db.select().from(attendees).all()[0]?.syncStatus).toBe("pending");
  });

  it("undo of an unsent check-in cancels locally without any dispatch", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport(), scope);
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });
    const result = undoCheckInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      idempotencyKey: "idem-undo",
    });

    expect(result).toBe("cancelled-unsent");
    expect(db.select().from(checkIns).all()).toEqual([]);
    const transport = okTransport();
    await runPush(db, transport, scope);
    expect(transport.checkIn).not.toHaveBeenCalled();
    expect(transport.undoCheckIn).not.toHaveBeenCalled();
  });

  it("queues undo after a check-in delivery was attempted", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport(), scope);
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });
    db.update(outboxOperations)
      .set({ attemptCount: 1, lastAttemptAt: "2026-07-01T00:00:00.000Z" })
      .run();

    expect(
      undoCheckInLocal(db, {
        localId: "local-1",
        eventDateId: null,
        idempotencyKey: "idem-undo",
      }),
    ).toBe("queued");
    expect(
      db
        .select()
        .from(outboxOperations)
        .all()
        .map((operation) => operation.type),
    ).toEqual(["CHECK_IN", "CHECK_IN_UNDO"]);
  });

  it("swaps a composed remark's placeholder for the server row on the ack", async () => {
    const db = makeTestDb();
    applyPulledAttendees(
      db,
      {
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        syncGeneration: 1,
        guestlistNamesById: new Map([["gl-1", "VIP"]]),
      },
      [serverNode("srv-1")],
    );
    createRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkLocalId: "local-r",
      body: "Radio channel 4",
      idempotencyKey: "idem-remark",
    });

    const transport = okTransport({
      createAttendeeRemark: vi.fn(async () => ({
        ...serverNode("srv-1", { version: 3 }),
        remarks: [
          {
            id: "srv-remark-1",
            body: "Radio channel 4",
            createdAt: "2026-07-01T11:00:00.000Z",
            updatedAt: "2026-07-01T11:00:00.000Z",
            createdBy: { firstName: "Door", lastName: "Lead" },
            createdByTitle: null,
          },
        ],
      })),
    });
    await runPush(db, transport, scope);

    expect(transport.createAttendeeRemark).toHaveBeenCalledWith(
      expect.objectContaining({
        attendeeServerId: "srv-1",
        clientOperationId: "idem-remark",
        body: "Radio channel 4",
      }),
    );
    expect(db.select().from(outboxOperations).all()).toEqual([]);
    expect(db.select().from(attendeeRemarks).all()).toEqual([
      expect.objectContaining({
        id: "srv-remark-1",
        body: "Radio channel 4",
        createdByName: "Door Lead",
        pendingOp: null,
      }),
    ]);
  });

  it("dispatches a combined decision and releases its unit marks on the ack", async () => {
    const db = makeTestDb();
    const pendingUnit = {
      id: "u-1",
      status: "PENDING",
      issuedAt: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      eventDate: null,
      item: { id: "item-1", name: "Day pass", category: "PASS", color: null },
    };
    applyPulledAttendees(
      db,
      {
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        syncGeneration: 1,
        guestlistNamesById: new Map([["gl-1", "VIP"]]),
      },
      [
        serverNode("srv-1", {
          status: "PENDING",
          assignedItems: [pendingUnit],
        }),
      ],
    );
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: true,
      idempotencyKey: "idem-approve",
    });

    const transport = okTransport({
      approveAttendee: vi.fn(async () =>
        serverNode("srv-1", {
          status: "APPROVED",
          version: 3,
          assignedItems: [{ ...pendingUnit, status: "APPROVED" }],
        }),
      ),
    });
    await runPush(db, transport, scope);

    expect(transport.approveAttendee).toHaveBeenCalledWith(
      expect.objectContaining({
        attendeeServerId: "srv-1",
        clientOperationId: "idem-approve",
        includeItems: true,
      }),
    );
    expect(db.select().from(outboxOperations).all()).toEqual([]);
    // The mark is gone, so the server's approved row landed in its place.
    expect(db.select().from(assignedItems).all()).toEqual([
      expect.objectContaining({
        id: "u-1",
        status: "APPROVED",
        pendingOp: null,
      }),
    ]);
  });

  it("preserves a later issue intent when the earlier approval is acknowledged", async () => {
    const db = makeTestDb();
    const pendingUnit = {
      id: "u-1",
      status: "PENDING",
      issuedAt: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      eventDate: null,
      item: { id: "item-1", name: "Day pass", category: "PASS", color: null },
    };
    applyPulledAttendees(
      db,
      {
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        syncGeneration: 1,
        guestlistNamesById: new Map(),
      },
      [serverNode("srv-1", { assignedItems: [pendingUnit] })],
    );
    applyUnitOperationLocal(db, "ITEM_APPROVE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "approve-1",
    });
    applyUnitOperationLocal(db, "ITEM_ISSUE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "issue-1",
    });
    const transport = okTransport({
      approveAssignedItems: vi.fn(async () =>
        serverNode("srv-1", {
          assignedItems: [{ ...pendingUnit, status: "APPROVED" }],
        }),
      ),
      issueAssignedItems: vi.fn(async () => {
        throw new AppError({ category: "offline", message: "offline" });
      }),
    });

    await runPush(db, transport, scope);

    expect(transport.approveAssignedItems).toHaveBeenCalledWith(
      expect.objectContaining({ clientOperationId: "approve-1" }),
    );
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      id: "u-1",
      status: "APPROVED",
      pendingOp: "issue",
    });
    expect(db.select().from(assignedItems).all()[0]?.issuedAt).not.toBeNull();
    expect(
      db
        .select()
        .from(outboxOperations)
        .all()
        .map((operation) => operation.type),
    ).toEqual(["ITEM_ISSUE"]);
  });

  it("dispatches a revoke with its operation id and preserves a later reactivation intent", async () => {
    const db = makeTestDb();
    const approvedUnit = {
      id: "u-1",
      status: "APPROVED",
      issuedAt: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      eventDate: null,
      item: { id: "item-1", name: "Day pass", category: "PASS", color: null },
    };
    applyPulledAttendees(
      db,
      {
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        syncGeneration: 1,
        guestlistNamesById: new Map(),
      },
      [serverNode("srv-1", { assignedItems: [approvedUnit] })],
    );
    // Quantity down, then back up, offline: revoke followed by reactivation.
    applyUnitOperationLocal(db, "ITEM_REVOKE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "revoke-1",
    });
    applyUnitOperationLocal(db, "ITEM_APPROVE", {
      attendeeLocalId: "srv-1",
      itemId: "item-1",
      eventDateId: null,
      unitIds: ["u-1"],
      idempotencyKey: "approve-1",
    });
    const transport = okTransport({
      revokeAssignedItems: vi.fn(async () =>
        serverNode("srv-1", {
          assignedItems: [{ ...approvedUnit, status: "REVOKED" }],
        }),
      ),
      approveAssignedItems: vi.fn(async () => {
        throw new AppError({ category: "offline", message: "offline" });
      }),
    });

    await runPush(db, transport, scope);

    expect(transport.revokeAssignedItems).toHaveBeenCalledWith(
      expect.objectContaining({
        assignedItemIds: ["u-1"],
        clientOperationId: "revoke-1",
      }),
    );
    // The revoke's ack must not release the queued reactivation's intent, and
    // the merge must not overwrite the unit's optimistic APPROVED state.
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      id: "u-1",
      status: "APPROVED",
      pendingOp: "approve",
    });
    expect(
      db
        .select()
        .from(outboxOperations)
        .all()
        .map((operation) => operation.type),
    ).toEqual(["ITEM_APPROVE"]);
  });
});
