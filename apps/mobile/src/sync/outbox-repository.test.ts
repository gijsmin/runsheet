import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import type { AppDb } from "@/db/client";
import { outboxOperations } from "@/db/schema";
import { createAttendeeLocal } from "@/features/attendees/repositories/attendee-write-repository";
import { makeTestDb } from "@/test/sqlite";
import { clearBackoffs, clearConnectivityBackoffs } from "./outbox-repository";

const scope = { accountId: "user-1", workspaceId: "ws-1", eventId: "ev-1" };

/** A queued create parked on a backoff, as the given category left it. */
const seedBackoff = (db: AppDb, localId: string, category: string): void => {
  createAttendeeLocal(db, {
    localId,
    idempotencyKey: `create-${localId}`,
    ...scope,
    input: {
      guestlistId: "gl-1",
      name: localId,
      eventDateIds: [],
      customFieldValues: [],
    },
  });
  db.update(outboxOperations)
    .set({
      nextAttemptAt: "2099-01-01T00:00:00.000Z",
      lastErrorCategory: category,
    })
    .where(eq(outboxOperations.entityLocalId, localId))
    .run();
};

const backoffOf = (db: AppDb, localId: string): string | null =>
  db
    .select({ nextAttemptAt: outboxOperations.nextAttemptAt })
    .from(outboxOperations)
    .where(eq(outboxOperations.entityLocalId, localId))
    .all()[0]?.nextAttemptAt ?? null;

describe("clearConnectivityBackoffs", () => {
  it("makes network waits due and leaves server-imposed waits scheduled", () => {
    const db = makeTestDb();
    seedBackoff(db, "offline-1", "offline");
    seedBackoff(db, "poor-1", "poorConnection");
    seedBackoff(db, "timeout-1", "timeout");
    seedBackoff(db, "rate-1", "rateLimited");
    seedBackoff(db, "server-1", "serverFailure");

    clearConnectivityBackoffs(db);

    expect(backoffOf(db, "offline-1")).toBeNull();
    expect(backoffOf(db, "poor-1")).toBeNull();
    expect(backoffOf(db, "timeout-1")).toBeNull();
    // A radio handover is not the server changing its mind: collapsing these
    // would turn every Wi-Fi/cellular flap into a burst against a server that
    // is already pushing back.
    expect(backoffOf(db, "rate-1")).not.toBeNull();
    expect(backoffOf(db, "server-1")).not.toBeNull();
  });
});

describe("clearBackoffs", () => {
  it("makes every wait due, because the person asked for it directly", () => {
    const db = makeTestDb();
    seedBackoff(db, "offline-1", "offline");
    seedBackoff(db, "rate-1", "rateLimited");

    clearBackoffs(db);

    expect(backoffOf(db, "offline-1")).toBeNull();
    expect(backoffOf(db, "rate-1")).toBeNull();
  });
});
