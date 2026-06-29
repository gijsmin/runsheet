import { describe, expect, it } from "vitest";
import {
  buildRealtimeEvent,
  REALTIME_SCHEMA_VERSION,
  realtimeEventSchema,
} from "./events";

const base = {
  type: "attendee.checked_in" as const,
  workspaceId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  eventId: "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
  attendeeId: "9b2e5f7a-0c1d-4e3a-8b6c-1a2b3c4d5e6f",
};

describe("realtime events", () => {
  it("stamps envelope fields and validates against the schema", () => {
    const event = buildRealtimeEvent(base);

    expect(event.type).toBe("attendee.checked_in");
    expect(event.schemaVersion).toBe(REALTIME_SCHEMA_VERSION);
    expect(event.id).toBeTruthy();
    expect(event.createdAt).toBeTruthy();
    expect(realtimeEventSchema.safeParse(event).success).toBe(true);
  });

  it("rejects an unknown event type", () => {
    const result = realtimeEventSchema.safeParse({
      ...base,
      type: "attendee.deleted",
      id: base.workspaceId,
      schemaVersion: 1,
      createdAt: new Date(0).toISOString(),
    });

    expect(result.success).toBe(false);
  });
});
