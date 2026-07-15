import { describe, expect, it } from "vitest";
import {
  attendeeRelations,
  attendeeRemarks,
  checkIns,
  guestlists,
  outboxOperations,
} from "@/db/schema";
import type { RemarkCreatePayload } from "@/sync/outbox-types";
import { makeTestDb } from "@/test/sqlite";
import type { SyncAttendeeNode } from "../attendee.types";
import {
  createRemarkLocal,
  evictEventRemarks,
  listAttendeeRemarks,
  listRelatedAttendees,
  updateRemarkLocal,
} from "./attendee-remark-repository";
import { applyPulledAttendees } from "./attendee-repository";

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

const remarkNode = (id: string, body: string) => ({
  id,
  body,
  createdAt: "2026-07-02T09:00:00.000Z",
  updatedAt: "2026-07-02T09:00:00.000Z",
  createdBy: { firstName: "Door", lastName: "Lead" },
  createdByTitle: "Stage Crew",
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
      color: "#FF0000",
      status: "ACTIVE",
    })
    .run();
  return db;
};

describe("remark pull merge", () => {
  it("adopts server remarks, skips unasked nodes, protects local intent", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [
      node({ remarks: [remarkNode("r-1", "Gate B only")] }),
    ]);
    expect(listAttendeeRemarks(db, "srv-1", scope(1))).toEqual([
      expect.objectContaining({
        id: "r-1",
        body: "Gate B only",
        createdByName: "Door Lead",
        createdByTitle: "Stage Crew",
        pendingOp: null,
      }),
    ]);
    expect(
      listAttendeeRemarks(db, "srv-1", {
        workspaceId: "ws-other",
        eventId: "ev-1",
      }),
    ).toEqual([]);

    // A compose not yet acknowledged survives the next pull.
    createRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkLocalId: "local-r",
      body: "Composed offline",
      idempotencyKey: "idem-r1",
    });
    applyPulledAttendees(db, scope(2), [
      node({ version: 2, remarks: [remarkNode("r-1", "Gate B only")] }),
    ]);
    expect(
      listAttendeeRemarks(db, "srv-1", scope(1)).map((remark) => remark.id),
    ).toEqual(["local-r", "r-1"]);

    // remarks undefined = the field wasn't requested; nothing is touched.
    applyPulledAttendees(db, scope(3), [node({ version: 3 })]);
    expect(listAttendeeRemarks(db, "srv-1", scope(1))).toHaveLength(2);

    // remarks [] = the server really has none; synced rows go, intent stays.
    applyPulledAttendees(db, scope(4), [node({ version: 4, remarks: [] })]);
    expect(
      listAttendeeRemarks(db, "srv-1", scope(1)).map((remark) => remark.id),
    ).toEqual(["local-r"]);
  });

  it("evicts local remarks when the view permission is gone", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [
      node({ remarks: [remarkNode("r-1", "Sensitive")] }),
    ]);
    evictEventRemarks(db, "ev-1");
    expect(db.select().from(attendeeRemarks).all()).toEqual([]);
  });
});

describe("remark local writes", () => {
  it("composes a placeholder plus a REMARK_CREATE carrying its idempotency key", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [node()]);
    createRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkLocalId: "local-r",
      body: "Needs a chaperone",
      idempotencyKey: "idem-r1",
    });

    const [operation] = db.select().from(outboxOperations).all();
    expect(operation).toMatchObject({
      type: "REMARK_CREATE",
      idempotencyKey: "idem-r1",
    });
    expect(JSON.parse(operation?.payloadJson ?? "{}")).toEqual({
      remarkLocalId: "local-r",
      body: "Needs a chaperone",
    });
    expect(listAttendeeRemarks(db, "srv-1", scope(1))[0]).toMatchObject({
      id: "local-r",
      pendingOp: "create",
    });
  });

  it("folds an edit into its own unattempted create and rotates the key", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [node()]);
    createRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkLocalId: "local-r",
      body: "First draft",
      idempotencyKey: "idem-r1",
    });

    expect(
      updateRemarkLocal(db, {
        attendeeLocalId: "srv-1",
        remarkId: "local-r",
        body: "Second draft",
        idempotencyKey: "idem-r2",
      }),
    ).toBe("coalesced");

    const operations = db.select().from(outboxOperations).all();
    expect(operations).toHaveLength(1);
    expect(operations[0]).toMatchObject({
      type: "REMARK_CREATE",
      idempotencyKey: "idem-r2",
    });
    expect(
      JSON.parse(operations[0]?.payloadJson ?? "{}") as RemarkCreatePayload,
    ).toMatchObject({ body: "Second draft" });
    expect(listAttendeeRemarks(db, "srv-1", scope(1))[0]?.body).toBe(
      "Second draft",
    );
  });

  it("refuses to edit a remark whose create is already in flight", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [node()]);
    createRemarkLocal(db, {
      attendeeLocalId: "srv-1",
      remarkLocalId: "local-r",
      body: "Sent already",
      idempotencyKey: "idem-r1",
    });
    db.update(outboxOperations).set({ status: "inflight" }).run();

    expect(
      updateRemarkLocal(db, {
        attendeeLocalId: "srv-1",
        remarkId: "local-r",
        body: "Too late to fold",
        idempotencyKey: "idem-r2",
      }),
    ).toBe("not-editable");
    expect(listAttendeeRemarks(db, "srv-1", scope(1))[0]?.body).toBe(
      "Sent already",
    );
  });

  it("queues a REMARK_UPDATE against a synced remark's server id", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [
      node({ remarks: [remarkNode("r-1", "Original")] }),
    ]);

    expect(
      updateRemarkLocal(db, {
        attendeeLocalId: "srv-1",
        remarkId: "r-1",
        body: "Corrected",
        idempotencyKey: "idem-u1",
      }),
    ).toBe("queued");

    const [operation] = db.select().from(outboxOperations).all();
    expect(operation?.type).toBe("REMARK_UPDATE");
    expect(JSON.parse(operation?.payloadJson ?? "{}")).toEqual({
      remarkServerId: "r-1",
      body: "Corrected",
    });
    expect(listAttendeeRemarks(db, "srv-1", scope(1))[0]).toMatchObject({
      body: "Corrected",
      pendingOp: "update",
    });

    // The optimistic body survives a pull still carrying the old text.
    applyPulledAttendees(db, scope(2), [
      node({ version: 2, remarks: [remarkNode("r-1", "Original")] }),
    ]);
    expect(listAttendeeRemarks(db, "srv-1", scope(1))[0]?.body).toBe(
      "Corrected",
    );
  });
});

describe("related attendees", () => {
  it("joins locally-synced counterparts and drops the missing ones", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [
      node({
        relatedAttendees: [
          { relationType: "plus_one", attendee: { id: "srv-2" } },
          { relationType: null, attendee: { id: "srv-ghost" } },
        ],
      }),
      node({
        id: "srv-2",
        displayNumber: 2,
        displayId: "VIP-2",
        name: "Grace",
      }),
    ]);
    db.insert(checkIns)
      .values({
        id: "c-1",
        attendeeId: "srv-2",
        workspaceId: "ws-1",
        eventId: "ev-1",
        eventDateId: "",
        checkedInAt: "2026-07-02T10:00:00.000Z",
      })
      .run();

    // srv-ghost was never synced locally — the join is the tombstone handling.
    expect(listRelatedAttendees(db, "srv-1", scope(1))).toEqual([
      expect.objectContaining({
        localId: "srv-2",
        name: "Grace",
        displayId: "VIP-2",
        guestlistName: "VIP",
        guestlistColor: "#FF0000",
        relationType: "plus_one",
        checkedInDateIds: [""],
      }),
    ]);
  });

  it("replaces relations wholesale on every asked pull", () => {
    const db = setup();
    applyPulledAttendees(db, scope(1), [
      node({
        relatedAttendees: [{ relationType: null, attendee: { id: "srv-2" } }],
      }),
      node({
        id: "srv-2",
        displayNumber: 2,
        displayId: "VIP-2",
        name: "Grace",
      }),
    ]);
    expect(db.select().from(attendeeRelations).all()).toHaveLength(1);

    // Removed remotely → next pull carries an empty list → local rows go.
    applyPulledAttendees(db, scope(2), [
      node({ version: 2, relatedAttendees: [] }),
    ]);
    expect(db.select().from(attendeeRelations).all()).toEqual([]);

    // Unasked (no permission) → untouched. Eviction handles revocation.
    applyPulledAttendees(db, scope(3), [
      node({
        version: 3,
        relatedAttendees: [{ relationType: null, attendee: { id: "srv-2" } }],
      }),
    ]);
    applyPulledAttendees(db, scope(4), [node({ version: 4 })]);
    expect(db.select().from(attendeeRelations).all()).toHaveLength(1);
  });
});
