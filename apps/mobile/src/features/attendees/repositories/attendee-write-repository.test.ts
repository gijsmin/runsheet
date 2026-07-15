import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { attendees, guestlists, outboxOperations } from "@/db/schema";
import {
  type AttendeeCreatePayload,
  type AttendeeUpdatePayload,
  parseBaseline,
  parsePayload,
} from "@/sync/outbox-types";
import { makeTestDb } from "@/test/sqlite";
import {
  checkInLocal,
  createAttendeeLocal,
  undoCheckInLocal,
  updateAttendeeLocal,
} from "./attendee-write-repository";

const scope = { accountId: "user-1", workspaceId: "ws-1", eventId: "ev-1" };

const seedGuestlist = (db: ReturnType<typeof makeTestDb>) => {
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
};

const create = (db: ReturnType<typeof makeTestDb>) =>
  createAttendeeLocal(db, {
    localId: "local-1",
    idempotencyKey: "idem-1",
    ...scope,
    input: {
      guestlistId: "gl-1",
      name: "Ada Lovelace",
      email: "ada@example.com",
      eventDateIds: ["d-1"],
      customFieldValues: [{ customFieldId: "cf-1", value: "Crew" }],
    },
  });

describe("createAttendeeLocal", () => {
  it("writes the row, values, and outbox op in one transaction", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    create(db);

    const [row] = db.select().from(attendees).all();
    expect(row).toMatchObject({
      id: "local-1",
      serverId: null,
      displayId: null,
      syncStatus: "pending",
      status: "APPROVED",
    });
    // Guestlist name lands in the search haystack immediately.
    expect(row?.searchText).toContain("vip");

    const [op] = db.select().from(outboxOperations).all();
    expect(op).toMatchObject({
      type: "ATTENDEE_CREATE",
      entityLocalId: "local-1",
      idempotencyKey: "idem-1",
      status: "pending",
    });
  });

  it("second create for the same entity is rejected by the active-key guard", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    create(db);
    expect(() => create(db)).toThrow();
    // The failed transaction rolled back completely — still exactly one row.
    expect(db.select().from(attendees).all()).toHaveLength(1);
  });
});

describe("updateAttendeeLocal coalescing", () => {
  it("merges an edit into an unsent create and rotates the idempotency key", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    create(db);

    const result = updateAttendeeLocal(db, {
      localId: "local-1",
      patch: {
        name: "Ada L.",
        customFieldValues: [{ customFieldId: "cf-2", value: 7 }],
      },
      newIdempotencyKey: "idem-2",
    });

    expect(result).toBe("coalesced");
    const ops = db.select().from(outboxOperations).all();
    expect(ops).toHaveLength(1);
    const op = ops[0];
    if (!op) throw new Error("expected op");
    expect(op.type).toBe("ATTENDEE_CREATE");
    expect(op.idempotencyKey).toBe("idem-2");
    const payload = parsePayload<AttendeeCreatePayload>(op);
    expect(payload.name).toBe("Ada L.");
    // Both custom field values survive the merge.
    expect(payload.customFieldValues).toHaveLength(2);
    // The local row reflects the edit.
    const [row] = db.select().from(attendees).all();
    expect(row?.name).toBe("Ada L.");
  });

  it("keeps an attempted create immutable and queues the edit behind it", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    create(db);
    db.update(outboxOperations)
      .set({
        status: "pending",
        attemptCount: 1,
        lastAttemptAt: "2026-07-13T10:00:00.000Z",
      })
      .run();

    expect(
      updateAttendeeLocal(db, {
        localId: "local-1",
        patch: { name: "Ada after send" },
        newIdempotencyKey: "idem-2",
      }),
    ).toBe("queued");

    const ops = db.select().from(outboxOperations).all();
    expect(ops).toHaveLength(2);
    const [createOp, updateOp] = ops;
    if (!createOp || !updateOp) throw new Error("expected two operations");
    expect(createOp.type).toBe("ATTENDEE_CREATE");
    expect(createOp.idempotencyKey).toBe("idem-1");
    expect(parsePayload<AttendeeCreatePayload>(createOp).name).toBe(
      "Ada Lovelace",
    );
    expect(updateOp.type).toBe("ATTENDEE_UPDATE");
    expect(updateOp.idempotencyKey).toBe("idem-2");
    expect(parsePayload<AttendeeUpdatePayload>(updateOp)).toEqual({
      name: "Ada after send",
    });
  });

  it("merges consecutive edits and keeps the ORIGINAL baseline per field", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    // Synced row (as if pulled from the server).
    db.insert(attendees)
      .values({
        id: "srv-1",
        serverId: "srv-1",
        ...scope,
        guestlistId: "gl-1",
        name: "Original Name",
        email: "orig@example.com",
        status: "APPROVED",
        searchText: "original",
        serverVersion: 5,
        localUpdatedAt: "2026-07-01T00:00:00.000Z",
      })
      .run();

    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { name: "First Edit" },
      newIdempotencyKey: "idem-a",
    });
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { name: "Second Edit", email: null },
      newIdempotencyKey: "idem-b",
    });

    const ops = db.select().from(outboxOperations).all();
    expect(ops).toHaveLength(1);
    const op = ops[0];
    if (!op) throw new Error("expected op");
    expect(op.idempotencyKey).toBe("idem-b");
    const payload = parsePayload<AttendeeUpdatePayload>(op);
    expect(payload).toEqual({ name: "Second Edit", email: null });
    const baseline = parseBaseline(op);
    // Name baseline is the ORIGINAL value, not the first edit's.
    expect(baseline?.fields.name).toBe("Original Name");
    expect(baseline?.fields.email).toBe("orig@example.com");
    expect(baseline?.baseVersion).toBe(5);
  });

  it("keeps an attempted update immutable and queues a later edit", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    db.insert(attendees)
      .values({
        id: "srv-1",
        serverId: "srv-1",
        ...scope,
        guestlistId: "gl-1",
        name: "Original Name",
        status: "APPROVED",
        searchText: "original",
        serverVersion: 5,
        localUpdatedAt: "2026-07-01T00:00:00.000Z",
      })
      .run();
    updateAttendeeLocal(db, {
      localId: "srv-1",
      patch: { name: "First Edit" },
      newIdempotencyKey: "idem-a",
    });
    db.update(outboxOperations)
      .set({
        status: "pending",
        attemptCount: 1,
        lastAttemptAt: "2026-07-13T10:00:00.000Z",
      })
      .run();

    expect(
      updateAttendeeLocal(db, {
        localId: "srv-1",
        patch: { email: "later@example.com" },
        newIdempotencyKey: "idem-b",
      }),
    ).toBe("queued");

    const ops = db.select().from(outboxOperations).all();
    expect(ops).toHaveLength(2);
    const [first, second] = ops;
    if (!first || !second) throw new Error("expected two operations");
    expect(first.idempotencyKey).toBe("idem-a");
    expect(parsePayload<AttendeeUpdatePayload>(first)).toEqual({
      name: "First Edit",
    });
    expect(second.idempotencyKey).toBe("idem-b");
    expect(parsePayload<AttendeeUpdatePayload>(second)).toEqual({
      email: "later@example.com",
    });
  });

  it("clearing the email stores an explicit null patch", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    create(db);
    updateAttendeeLocal(db, {
      localId: "local-1",
      patch: { email: null },
      newIdempotencyKey: "idem-2",
    });
    const [row] = db
      .select()
      .from(attendees)
      .where(eq(attendees.id, "local-1"))
      .all();
    expect(row?.email).toBeNull();
  });
});

describe("checkInLocal", () => {
  it("is guarded against duplicate taps at the database level", () => {
    const db = makeTestDb();
    seedGuestlist(db);
    create(db);
    const first = checkInLocal(db, {
      localId: "local-1",
      eventDateId: "d-1",
      checkInLocalId: "ci-1",
      idempotencyKey: "idem-ci-1",
      checkedInByName: "Me",
    });
    const second = checkInLocal(db, {
      localId: "local-1",
      eventDateId: "d-1",
      checkInLocalId: "ci-2",
      idempotencyKey: "idem-ci-2",
      checkedInByName: "Me",
    });
    expect(first).toBe("applied");
    expect(second).toBe("already-checked-in");
  });

  it("checks in anyway on a date the attendee doesn't attend, and undoes it", () => {
    // The server accepts any same-event date ("Check in anyway"); attendance is
    // presentation, not a write-path constraint.
    const db = makeTestDb();
    seedGuestlist(db);
    create(db); // attends only d-1
    expect(
      checkInLocal(db, {
        localId: "local-1",
        eventDateId: "d-other",
        checkInLocalId: "ci-1",
        idempotencyKey: "idem-ci-1",
        checkedInByName: "Me",
      }),
    ).toBe("applied");
    expect(
      undoCheckInLocal(db, {
        localId: "local-1",
        eventDateId: "d-other",
        idempotencyKey: "idem-undo-1",
      }),
    ).toBe("cancelled-unsent");
  });
});
