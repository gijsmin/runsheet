import { describe, expect, it } from "vitest";
import { getWorkspaceRoleDescription } from "@/modules/workspaces/roles/lib/role-display";

const t = ((key: string) => key) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

describe("getWorkspaceRoleDescription", () => {
  it("prefers an explicit description over the key-based default", () => {
    expect(
      getWorkspaceRoleDescription(
        { description: "Custom role description", key: "owner" },
        t,
      ),
    ).toBe("Custom role description");
  });

  it("falls back to the owner description when key='owner' and no description", () => {
    expect(getWorkspaceRoleDescription({ key: "owner" }, t)).toBe(
      "members.workspaceRole.descriptions.owner",
    );
  });

  it("falls back to the admin description when key='admin'", () => {
    expect(getWorkspaceRoleDescription({ key: "admin" }, t)).toBe(
      "members.workspaceRole.descriptions.admin",
    );
  });

  it("maps event_creator and guestlist_manager to their camelCase keys", () => {
    expect(getWorkspaceRoleDescription({ key: "event_creator" }, t)).toBe(
      "members.workspaceRole.descriptions.eventCreator",
    );
    expect(getWorkspaceRoleDescription({ key: "guestlist_manager" }, t)).toBe(
      "members.workspaceRole.descriptions.guestlistManager",
    );
  });

  it("returns the custom description for unknown keys and missing keys", () => {
    expect(getWorkspaceRoleDescription({ key: "stranger" }, t)).toBe(
      "members.workspaceRole.descriptions.custom",
    );
    expect(getWorkspaceRoleDescription({}, t)).toBe(
      "members.workspaceRole.descriptions.custom",
    );
    expect(getWorkspaceRoleDescription({ key: null }, t)).toBe(
      "members.workspaceRole.descriptions.custom",
    );
  });
});
