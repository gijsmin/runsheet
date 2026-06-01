import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/app-error";
import {
  isDeactivateWorkspaceSuccessError,
  isRestoreWorkspaceSuccessError,
  mapDeactivateWorkspaceError,
  mapRestoreWorkspaceError,
} from "@/modules/workspaces/settings/lib/workspace-lifecycle-error-map";

describe("workspace lifecycle error maps", () => {
  it("maps deactivate-specific error codes", () => {
    expect(
      mapDeactivateWorkspaceError(
        new AppError({ code: "NOT_FOUND", message: "not found" }),
      ),
    ).toBe("workspaceSettings.dangerZone.deactivate.errors.unavailable");
    expect(
      mapDeactivateWorkspaceError(
        new AppError({ code: "FORBIDDEN", message: "forbidden" }),
      ),
    ).toBe("workspaceSettings.dangerZone.deactivate.errors.unavailable");
    expect(
      isDeactivateWorkspaceSuccessError(
        new AppError({
          code: "WORKSPACE_ALREADY_DEACTIVATED",
          message: "closed",
        }),
      ),
    ).toBe(true);
  });

  it("maps restore-specific error codes", () => {
    expect(
      mapRestoreWorkspaceError(
        new AppError({ code: "NOT_FOUND", message: "not found" }),
      ),
    ).toBe("workspaces.closed.errors.notFound");
    expect(
      isRestoreWorkspaceSuccessError(
        new AppError({ code: "WORKSPACE_NOT_DEACTIVATED", message: "active" }),
      ),
    ).toBe(true);
  });
});
