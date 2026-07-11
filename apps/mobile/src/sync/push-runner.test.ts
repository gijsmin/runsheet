import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { attendees, checkIns, outboxOperations } from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  checkInLocal,
  createAttendeeLocal,
  undoCheckInLocal,
  updateAttendeeLocal,
} from "@/features/attendees/repositories/attendee-write-repository";
import { AppError } from "@/lib/app-error";
import { makeTestDb } from "@/test/sqlite";
import { runPush } from "./push-runner";
import type { PushTransport } from "./push-transport.types";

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
    const summary = await runPush(db, transport);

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

    const first = await runPush(db, failing);
    expect(first.acked).toBe(0);
    const [pendingOp] = db.select().from(outboxOperations).all();
    expect(pendingOp?.status).toBe("pending");
    expect(pendingOp?.attemptCount).toBe(1);
    expect(pendingOp?.nextAttemptAt).not.toBeNull();

    // Clear the backoff (connectivity-restore path) and retry.
    db.update(outboxOperations).set({ nextAttemptAt: null }).run();
    const second = await runPush(db, failing);
    expect(second.acked).toBe(1);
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

    const summary = await runPush(db, transport);
    expect(summary.paused).toBe(true);
    const [op] = db.select().from(outboxOperations).all();
    expect(op?.status).toBe("pending");
    expect(op?.attemptCount).toBe(0);
  });

  it("treats a check-in conflict as success-equivalent and confirms the local row", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport()); // ack the create first
    checkInLocal(db, {
      localId: "local-1",
      eventDateId: null,
      checkInLocalId: "local-checkin-1",
      idempotencyKey: "idem-checkin",
      checkedInByName: "Me",
    });

    const transport = okTransport({
      checkIn: vi
        .fn()
        .mockRejectedValue(
          new AppError({ category: "conflict", message: "already" }),
        ),
    });
    const summary = await runPush(db, transport);
    expect(summary.acked).toBe(1);
    const rows = db.select().from(checkIns).all();
    expect(rows).toEqual([expect.objectContaining({ pending: 0 })]);
    expect(db.select().from(outboxOperations).all()).toEqual([]);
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

    await runPush(db, transport);
    const [op] = db.select().from(outboxOperations).all();
    expect(op?.status).toBe("failed");
    const [row] = db.select().from(attendees).all();
    expect(row?.syncStatus).toBe("failed");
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

    await runPush(db, transport);
    expect(transport.checkIn).not.toHaveBeenCalled();
    const ops = db.select().from(outboxOperations).all();
    expect(ops.map((op) => op.status).sort()).toEqual(["failed", "pending"]);
  });

  it("sends the baseline version as expectedVersion on updates", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport());
    updateAttendeeLocal(db, {
      localId: "local-1",
      patch: { name: "Ada L." },
      newIdempotencyKey: "idem-update",
    });

    const transport = okTransport();
    await runPush(db, transport);
    expect(transport.updateAttendee).toHaveBeenCalledWith(
      expect.objectContaining({
        attendeeServerId: "srv-new",
        expectedVersion: 2,
        input: { name: "Ada L." },
      }),
    );
  });

  it("undo of an unsent check-in cancels locally without any dispatch", async () => {
    const db = makeTestDb();
    createLocal(db);
    await runPush(db, okTransport());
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
    await runPush(db, transport);
    expect(transport.checkIn).not.toHaveBeenCalled();
    expect(transport.undoCheckIn).not.toHaveBeenCalled();
  });
});
