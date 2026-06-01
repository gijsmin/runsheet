import type { Workspace } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertWorkspaceActive } from "./assertions";

const workspace = (patch: Partial<Workspace> = {}): Workspace =>
  ({
    id: "workspace_1",
    name: "Workspace",
    slug: "workspace",
    defaultTimezone: "UTC",
    defaultLocale: "en",
    startOfWeek: "monday",
    logoFileId: null,
    deactivatedAt: null,
    deactivatedBy: null,
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
    ...patch,
  }) as Workspace;

describe("assertWorkspaceActive", () => {
  it("keeps active workspaces available to callers", () => {
    const value: Workspace | null = workspace();

    assertWorkspaceActive(value);

    expect(value.id).toBe("workspace_1");
  });

  it("throws NOT_FOUND for missing workspaces", () => {
    expect(() => assertWorkspaceActive(null)).toThrow(ApiError);
  });

  it("throws NOT_FOUND for deactivated workspaces", () => {
    expect.assertions(1);

    try {
      assertWorkspaceActive(
        workspace({ deactivatedAt: new Date("2026-05-02T00:00:00.000Z") }),
      );
    } catch (err) {
      expect(err).toMatchObject({
        code: "NOT_FOUND",
        message: "Workspace not found",
      });
    }
  });
});
