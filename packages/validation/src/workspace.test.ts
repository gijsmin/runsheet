import { describe, expect, it } from "vitest";
import {
  acceptWorkspaceInvitationInputSchema,
  createRoleInputSchema,
  inviteWorkspaceMemberInputSchema,
  toWorkspaceSlugBase,
  updateWorkspaceInputSchema,
  updateWorkspaceMemberInputSchema,
  workspaceLocaleSchema,
  workspaceMemberTitleSchema,
  workspaceSlugSchema,
} from "./workspace";

describe("workspace validation schemas", () => {
  it("derives and validates workspace slugs", () => {
    expect(toWorkspaceSlugBase("Café && Crew")).toBe("cafe-crew");
    expect(workspaceSlugSchema.safeParse("sign-in").success).toBe(true);
    expect(workspaceSlugSchema.safeParse("invalid_slug").success).toBe(false);
  });

  it("validates workspace preferences and non-empty updates", () => {
    expect(workspaceLocaleSchema.safeParse("nl-NL").success).toBe(true);
    expect(updateWorkspaceInputSchema.parse({ startOfWeek: "MONDAY" })).toEqual(
      { startOfWeek: "monday" },
    );
    expect(
      updateWorkspaceInputSchema.parse({ defaultTimezone: "   " }),
    ).toEqual({ defaultTimezone: null });
    expect(updateWorkspaceInputSchema.safeParse({}).success).toBe(false);
  });

  it("validates role creation and invitation tokens", () => {
    expect(
      createRoleInputSchema.parse({
        scope: "EVENT",
        name: " Door ",
        permissionKeys: ["event.manage"],
      }),
    ).toEqual({
      scope: "EVENT",
      name: "Door",
      permissionKeys: ["event.manage"],
    });

    expect(
      inviteWorkspaceMemberInputSchema.safeParse({
        email: " friend@example.com ",
        roleId: "8e87f991-2357-48ab-997b-620132a3b2c4",
      }).success,
    ).toBe(true);
    expect(
      acceptWorkspaceInvitationInputSchema.safeParse({
        token: "A".repeat(24),
      }).success,
    ).toBe(true);
  });

  it("validates the member title (trim, max 80, nullable)", () => {
    expect(workspaceMemberTitleSchema.parse("  Production  ")).toBe(
      "Production",
    );
    expect(workspaceMemberTitleSchema.safeParse("A".repeat(80)).success).toBe(
      true,
    );
    expect(workspaceMemberTitleSchema.safeParse("A".repeat(81)).success).toBe(
      false,
    );

    // Title sets a value, null clears it, and an absent title is rejected.
    expect(
      updateWorkspaceMemberInputSchema.parse({ title: " Access Lead " }),
    ).toEqual({ title: "Access Lead" });
    expect(updateWorkspaceMemberInputSchema.parse({ title: null })).toEqual({
      title: null,
    });
    expect(updateWorkspaceMemberInputSchema.safeParse({}).success).toBe(false);
  });
});
