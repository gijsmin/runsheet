import { describe, expect, it } from "vitest";
import { attendees, outboxOperations } from "@/db/schema";
import { createAttendeeLocal } from "@/features/attendees/repositories/attendee-write-repository";
import { makeTestDb } from "@/test/sqlite";
import { parsePermissions, removeLocalEventData } from "./event-repository";

describe("parsePermissions", () => {
  it("accepts string arrays and rejects malformed or wrong-shaped JSON", () => {
    expect(parsePermissions('["attendee.view"]')).toEqual(["attendee.view"]);
    expect(parsePermissions('{"permission":"attendee.view"}')).toEqual([]);
    expect(parsePermissions("not-json")).toEqual([]);
  });
});

describe("removeLocalEventData", () => {
  it("refuses to cascade-delete queued attendee work", () => {
    const db = makeTestDb();
    createAttendeeLocal(db, {
      localId: "local-1",
      idempotencyKey: "create-1",
      accountId: "user-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      input: {
        guestlistId: "gl-1",
        name: "Offline attendee",
        eventDateIds: [],
        customFieldValues: [],
      },
    });

    expect(removeLocalEventData(db, "ev-1")).toBe(false);
    expect(db.select().from(attendees).all()).toHaveLength(1);
    expect(db.select().from(outboxOperations).all()).toHaveLength(1);

    db.delete(outboxOperations).run();
    expect(removeLocalEventData(db, "ev-1")).toBe(true);
    expect(db.select().from(attendees).all()).toEqual([]);
  });
});
