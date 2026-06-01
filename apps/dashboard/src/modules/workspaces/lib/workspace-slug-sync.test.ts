import { describe, expect, it } from "vitest";
import { getWorkspaceSlugAfterNameChange } from "@/modules/workspaces/lib/workspace-slug-sync";

describe("getWorkspaceSlugAfterNameChange", () => {
  it("slugifies the workspace name while the slug has not been edited", () => {
    expect(
      getWorkspaceSlugAfterNameChange({
        name: "Brightline Events",
        currentSlug: "",
        hasManualSlugEdit: false,
      }),
    ).toBe("brightline-events");
  });

  it("preserves a manually edited slug", () => {
    expect(
      getWorkspaceSlugAfterNameChange({
        name: "Brightline Events",
        currentSlug: "ops-team",
        hasManualSlugEdit: true,
      }),
    ).toBe("ops-team");
  });

  it("preserves a manually cleared slug", () => {
    expect(
      getWorkspaceSlugAfterNameChange({
        name: "Brightline Events",
        currentSlug: "",
        hasManualSlugEdit: true,
      }),
    ).toBe("");
  });
});
