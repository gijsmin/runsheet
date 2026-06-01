import { describe, expect, it } from "vitest";
import { isWorkspaceDeactivateConfirmationValid } from "@/modules/workspaces/settings/lib/deactivate-workspace-confirmation";

describe("isWorkspaceDeactivateConfirmationValid", () => {
  it("requires the typed workspace name", () => {
    expect(
      isWorkspaceDeactivateConfirmationValid("Northpoint Studio", ""),
    ).toBe(false);
    expect(
      isWorkspaceDeactivateConfirmationValid("Northpoint Studio", "Northpoint"),
    ).toBe(false);
    expect(
      isWorkspaceDeactivateConfirmationValid(
        "Northpoint Studio",
        "Northpoint Studio",
      ),
    ).toBe(true);
  });

  it("trims surrounding whitespace and ignores case", () => {
    expect(
      isWorkspaceDeactivateConfirmationValid(
        "Northpoint Studio",
        "  Northpoint Studio  ",
      ),
    ).toBe(true);
    expect(
      isWorkspaceDeactivateConfirmationValid(
        "Northpoint Studio",
        "northpoint studio",
      ),
    ).toBe(true);
  });
});
