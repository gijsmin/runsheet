import type { Event } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertEventEditable, assertEventExists } from "./assertions";

const event = (patch: Partial<Event> = {}): Event =>
  ({
    id: "event_1",
    workspaceId: "workspace_1",
    name: "Launch",
    slug: "launch",
    description: null,
    location: null,
    timezone: "UTC",
    status: "active",
    imageFileId: null,
    archivedAt: null,
    deletedAt: null,
    createdBy: "user_1",
    updatedBy: "user_1",
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
    ...patch,
  }) as Event;

describe("assertEventExists", () => {
  it("keeps non-deleted events available to callers", () => {
    const value: Event | null = event();

    assertEventExists(value);

    expect(value.id).toBe("event_1");
  });

  it("throws NOT_FOUND for missing events", () => {
    expect(() => assertEventExists(null)).toThrow(ApiError);
  });

  it("throws NOT_FOUND for deleted events", () => {
    expect.assertions(1);

    try {
      assertEventExists(
        event({ deletedAt: new Date("2026-05-02T00:00:00.000Z") }),
      );
    } catch (err) {
      expect(err).toMatchObject({
        code: "NOT_FOUND",
        message: "Event not found",
      });
    }
  });
});

describe("assertEventEditable", () => {
  it("allows active non-deleted events", () => {
    expect(() => assertEventEditable(event())).not.toThrow();
  });

  it("throws INVALID_INPUT for archived events", () => {
    expect(() => assertEventEditable(event({ status: "archived" }))).toThrow(
      ApiError,
    );

    try {
      assertEventEditable(event({ status: "archived" }));
    } catch (err) {
      expect(err).toMatchObject({
        code: "INVALID_INPUT",
        message: "Event is archived",
      });
    }
  });
});
