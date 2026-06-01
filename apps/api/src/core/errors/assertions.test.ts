import { describe, expect, it } from "vitest";
import { ApiError } from "./api-error";
import { assertExists, assertFound, assertNonDeleted } from "./assertions";

describe("assertFound", () => {
  it("keeps non-null values available to callers", () => {
    const value: { id: string } | null = { id: "workspace_1" };

    assertFound(value, "Workspace not found");

    expect(value.id).toBe("workspace_1");
  });

  it("throws NOT_FOUND with the provided message when value is absent", () => {
    expect(() => assertFound(null, "Workspace not found")).toThrow(ApiError);

    try {
      assertFound(undefined, "Workspace not found");
    } catch (err) {
      expect(err).toMatchObject({
        code: "NOT_FOUND",
        message: "Workspace not found",
      });
    }
  });
});

describe("assertExists", () => {
  it("keeps non-null values available to callers", () => {
    const value: { id: string } | null = { id: "workspace_1" };

    assertExists(value, "Workspace");

    expect(value.id).toBe("workspace_1");
  });

  it("throws NOT_FOUND with the entity name when value is absent", () => {
    expect(() => assertExists(null, "Workspace")).toThrow(ApiError);

    try {
      assertExists(undefined, "Workspace");
    } catch (err) {
      expect(err).toMatchObject({
        code: "NOT_FOUND",
        message: "Workspace not found",
      });
    }
  });
});

describe("assertNonDeleted", () => {
  it("keeps non-deleted rows available to callers", () => {
    const value: { id: string; deletedAt: Date | null } | null = {
      id: "event_1",
      deletedAt: null,
    };

    assertNonDeleted(value, "Event not found");

    expect(value.id).toBe("event_1");
    expect(value.deletedAt).toBeNull();
  });

  it("throws NOT_FOUND when the row is absent", () => {
    expect(() => assertNonDeleted(null, "Event not found")).toThrow(ApiError);
  });

  it("throws NOT_FOUND when the row is soft-deleted", () => {
    expect(() =>
      assertNonDeleted(
        { id: "event_1", deletedAt: new Date("2026-05-01T00:00:00.000Z") },
        "Event not found",
      ),
    ).toThrow(ApiError);

    try {
      assertNonDeleted(
        { id: "event_1", deletedAt: new Date("2026-05-01T00:00:00.000Z") },
        "Event not found",
      );
    } catch (err) {
      expect(err).toMatchObject({
        code: "NOT_FOUND",
        message: "Event not found",
      });
    }
  });
});
