import { describe, expect, it } from "vitest";
import { attendees, checkIns } from "@/db/schema";
import { makeTestDb } from "@/test/sqlite";
import { listAttendees } from "../repositories/attendee-repository";
import { escapeLikePattern } from "./attendee-search";

const now = "2026-07-11T10:00:00.000Z";

const seedAttendee = (
  db: ReturnType<typeof makeTestDb>,
  id: string,
  overrides: Partial<typeof attendees.$inferInsert> = {},
) => {
  db.insert(attendees)
    .values({
      id,
      accountId: "user-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      guestlistId: "gl-1",
      name: `Name ${id}`,
      status: "APPROVED",
      searchText: `name ${id}`.toLowerCase(),
      localUpdatedAt: now,
      ...overrides,
    })
    .run();
};

describe("escapeLikePattern", () => {
  it("escapes SQL LIKE wildcards", () => {
    expect(escapeLikePattern("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });
});

describe("listAttendees filtering", () => {
  it("always scopes to workspace and event", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1");
    seedAttendee(db, "other-ws", { workspaceId: "ws-2" });
    seedAttendee(db, "other-ev", { eventId: "ev-2" });

    const rows = listAttendees(db, { workspaceId: "ws-1", eventId: "ev-1" });
    expect(rows.map((row) => row.localId)).toEqual(["a-1"]);
  });

  it("searches case-insensitively with literal wildcard handling", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", {
      name: "Ada Lovelace",
      searchText: "ada lovelace vip-12 crew",
    });
    seedAttendee(db, "a-2", {
      name: "Grace Hopper",
      searchText: "grace hopper ga-7 100% legit",
    });

    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        search: "ADA",
      }).map((row) => row.localId),
    ).toEqual(["a-1"]);
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        search: "vip-12",
      }).map((row) => row.localId),
    ).toEqual(["a-1"]);
    // "%" must match literally, not as a wildcard.
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        search: "100%",
      }).map((row) => row.localId),
    ).toEqual(["a-2"]);
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        search: "100ersatz",
      }),
    ).toEqual([]);
  });

  it("filters by guestlist, status, and check-in state", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { guestlistId: "gl-1", status: "APPROVED" });
    seedAttendee(db, "a-2", { guestlistId: "gl-2", status: "PENDING" });
    db.insert(checkIns)
      .values({
        id: "c-1",
        attendeeId: "a-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        eventDateId: "",
        checkedInAt: now,
      })
      .run();

    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        guestlistId: "gl-2",
      }).map((row) => row.localId),
    ).toEqual(["a-2"]);
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        status: "PENDING",
      }).map((row) => row.localId),
    ).toEqual(["a-2"]);
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        checkedIn: true,
      }).map((row) => row.localId),
    ).toEqual(["a-1"]);
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        checkedIn: false,
      }).map((row) => row.localId),
    ).toEqual(["a-2"]);
  });

  it("hides remotely-deleted rows", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { deletedRemotely: 1 });
    expect(listAttendees(db, { workspaceId: "ws-1", eventId: "ev-1" })).toEqual(
      [],
    );
  });

  it("separates changes still on the way from changes that need attention", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { syncStatus: "synced" });
    seedAttendee(db, "a-2", { syncStatus: "pending" });
    seedAttendee(db, "a-3", { syncStatus: "failed" });
    seedAttendee(db, "a-4", { syncStatus: "conflict" });

    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        savedOnDeviceOnly: true,
      }).map((row) => row.localId),
    ).toEqual(["a-2"]);
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        needsAttentionOnly: true,
      })
        .map((row) => row.localId)
        .sort(),
    ).toEqual(["a-3", "a-4"]);
  });

  it("surfaces remotely-deleted rows under needs-attention — the only route back to them", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { deletedRemotely: 1, syncStatus: "conflict" });
    expect(listAttendees(db, { workspaceId: "ws-1", eventId: "ev-1" })).toEqual(
      [],
    );
    expect(
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        needsAttentionOnly: true,
      }).map((row) => row.localId),
    ).toEqual(["a-1"]);
  });
});
