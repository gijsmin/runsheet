import { eq, inArray } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  assignedItems,
  attendees,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import type { AttendeeDecisionPayload } from "@/sync/outbox-types";
import { makeTestDb } from "@/test/sqlite";
import type { SyncAttendeeNode } from "../attendee.types";
import { applyPulledAttendees, getAttendeeDetail } from "./attendee-repository";
import { setAttendeeStatusLocal } from "./attendee-write-repository";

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
  name: "Ada",
  email: null,
  status: "PENDING",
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
  return db;
};

const seedUnit = (
  db: ReturnType<typeof makeTestDb>,
  id: string,
  overrides: Partial<typeof assignedItems.$inferInsert> = {},
) => {
  db.insert(assignedItems)
    .values({
      id,
      attendeeId: "srv-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      itemId: "item-1",
      itemName: "Day pass",
      itemCategory: "PASS",
      eventDateId: null,
      status: "PENDING",
      issuedAt: null,
      createdAt: "2026-07-01T00:00:00.000Z",
      ...overrides,
    })
    .run();
};

const decisionPayload = (
  db: ReturnType<typeof makeTestDb>,
): AttendeeDecisionPayload => {
  const op = db.select().from(outboxOperations).all()[0];
  if (!op) throw new Error("expected one outbox operation");
  return JSON.parse(op.payloadJson) as AttendeeDecisionPayload;
};

describe("setAttendeeStatusLocal", () => {
  it("flips status optimistically and queues one idempotent op", () => {
    const db = setup();
    expect(
      setAttendeeStatusLocal(db, {
        localId: "srv-1",
        decision: "approve",
        includeItems: false,
        idempotencyKey: "idem-1",
      }),
    ).toBe("applied");

    expect(getAttendeeDetail(db, "srv-1", scope(1))?.status).toBe("APPROVED");
    const ops = db.select().from(outboxOperations).all();
    expect(ops.map((op) => op.type)).toEqual(["ATTENDEE_APPROVE"]);
    expect(decisionPayload(db)).toEqual({
      includeItems: false,
      markedUnitIds: [],
      previousStatus: "PENDING",
    });
    expect(db.select().from(attendees).all()[0]?.syncStatus).toBe("pending");
  });

  it("supersedes a still-pending opposite decision", () => {
    const db = setup();
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: false,
      idempotencyKey: "idem-1",
    });
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "decline",
      includeItems: false,
      idempotencyKey: "idem-2",
    });
    expect(getAttendeeDetail(db, "srv-1", scope(1))?.status).toBe("DECLINED");
    const ops = db.select().from(outboxOperations).all();
    expect(ops.map((op) => op.type)).toEqual(["ATTENDEE_DECLINE"]);
    // The rollback anchor survives the supersede: the attendee was PENDING
    // before the first decision, not APPROVED.
    expect(decisionPayload(db).previousStatus).toBe("PENDING");
  });

  it("queues behind an opposite decision after delivery was attempted", () => {
    const db = setup();
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: false,
      idempotencyKey: "idem-1",
    });
    db.update(outboxOperations)
      .set({ attemptCount: 1, lastAttemptAt: "2026-07-01T00:00:00.000Z" })
      .run();

    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "decline",
      includeItems: false,
      idempotencyKey: "idem-2",
    });

    expect(
      db
        .select()
        .from(outboxOperations)
        .all()
        .map((operation) => operation.type),
    ).toEqual(["ATTENDEE_APPROVE", "ATTENDEE_DECLINE"]);
  });

  it("no-ops when already at the target status", () => {
    const db = setup();
    db.update(attendees)
      .set({ status: "APPROVED" })
      .where(eq(attendees.id, "srv-1"))
      .run();
    expect(
      setAttendeeStatusLocal(db, {
        localId: "srv-1",
        decision: "approve",
        includeItems: false,
        idempotencyKey: "idem-1",
      }),
    ).toBe("no-change");
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("keeps the optimistic status when a pull arrives before the ack", () => {
    const db = setup();
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: false,
      idempotencyKey: "idem-1",
    });
    // Server still reports PENDING (decision not yet processed).
    applyPulledAttendees(db, scope(2), [
      node({ status: "PENDING", version: 2 }),
    ]);
    expect(getAttendeeDetail(db, "srv-1", scope(1))?.status).toBe("APPROVED");
  });

  it("includeItems marks the pending units and records them in the payload", () => {
    const db = setup();
    seedUnit(db, "u-pending");
    seedUnit(db, "u-approved", { status: "APPROVED" });
    seedUnit(db, "u-issued", {
      status: "APPROVED",
      issuedAt: "2026-07-02T00:00:00.000Z",
    });
    seedUnit(db, "u-placeholder", { pendingOp: "assign" });

    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: true,
      idempotencyKey: "idem-1",
    });

    // Only the free pending unit is marked — approved/issued units are never
    // touched, and a unit owned by another operation keeps its own intent.
    expect(decisionPayload(db)).toEqual({
      includeItems: true,
      markedUnitIds: ["u-pending"],
      previousStatus: "PENDING",
    });
    const units = new Map(
      db
        .select()
        .from(assignedItems)
        .all()
        .map((unit) => [unit.id, unit]),
    );
    expect(units.get("u-pending")).toMatchObject({
      status: "APPROVED",
      pendingOp: "approve",
    });
    expect(units.get("u-approved")).toMatchObject({
      status: "APPROVED",
      pendingOp: null,
    });
    expect(units.get("u-issued")?.issuedAt).toBe("2026-07-02T00:00:00.000Z");
    expect(units.get("u-placeholder")).toMatchObject({
      status: "PENDING",
      pendingOp: "assign",
    });
  });

  it("declining with items marks pending units as declined", () => {
    const db = setup();
    seedUnit(db, "u-pending");
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "decline",
      includeItems: true,
      idempotencyKey: "idem-1",
    });
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      status: "DECLINED",
      pendingOp: "decline",
    });
  });

  it("supersede un-marks the previous decision's units before re-marking", () => {
    const db = setup();
    seedUnit(db, "u-pending");
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: true,
      idempotencyKey: "idem-1",
    });
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "decline",
      includeItems: true,
      idempotencyKey: "idem-2",
    });

    expect(decisionPayload(db)).toEqual({
      includeItems: true,
      markedUnitIds: ["u-pending"],
      previousStatus: "PENDING",
    });
    expect(
      db
        .select()
        .from(assignedItems)
        .where(inArray(assignedItems.id, ["u-pending"]))
        .all()[0],
    ).toMatchObject({ status: "DECLINED", pendingOp: "decline" });
  });

  it("marked units survive a pull that still reports them pending", () => {
    const db = setup();
    seedUnit(db, "u-pending");
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      includeItems: true,
      idempotencyKey: "idem-1",
    });
    applyPulledAttendees(db, scope(2), [
      node({
        status: "PENDING",
        version: 2,
        assignedItems: [
          {
            id: "u-pending",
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
    expect(db.select().from(assignedItems).all()[0]).toMatchObject({
      status: "APPROVED",
      pendingOp: "approve",
    });
  });
});
