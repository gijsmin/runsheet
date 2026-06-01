import { describe, expect, it } from "vitest";
import { validateRoleCreateDraft } from "@/modules/workspaces/roles/lib/role-create-draft";

describe("validateRoleCreateDraft", () => {
  it("requires a role name between 1 and 60 characters", () => {
    expect(validateRoleCreateDraft({ name: "   ", description: "" })).toEqual({
      ok: false,
      errorKey: "roles.errors.roleNameInvalid",
    });
    expect(
      validateRoleCreateDraft({ name: "x".repeat(61), description: "" }),
    ).toEqual({
      ok: false,
      errorKey: "roles.errors.roleNameInvalid",
    });
  });

  it("requires a description no longer than 500 characters", () => {
    expect(
      validateRoleCreateDraft({
        name: "Event Lead",
        description: "x".repeat(501),
      }),
    ).toEqual({
      ok: false,
      errorKey: "roles.errors.roleDescriptionTooLong",
    });
  });

  it("returns trimmed mutation values for a valid draft", () => {
    expect(
      validateRoleCreateDraft({
        name: "  Event Lead  ",
        description: "  Runs the floor  ",
      }),
    ).toEqual({
      ok: true,
      value: {
        name: "Event Lead",
        description: "Runs the floor",
      },
    });
    expect(
      validateRoleCreateDraft({ name: "Event Lead", description: "   " }),
    ).toEqual({
      ok: true,
      value: {
        name: "Event Lead",
        description: null,
      },
    });
  });
});
