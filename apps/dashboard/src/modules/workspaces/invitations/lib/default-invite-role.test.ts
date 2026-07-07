import { describe, expect, it } from "vitest";
import { pickDefaultInviteRoleId } from "./default-invite-role";

describe("pickDefaultInviteRoleId", () => {
  it("prefers the viewer role even when it is not first (not Owner)", () => {
    expect(
      pickDefaultInviteRoleId([
        { id: "owner-id", key: "owner" },
        { id: "admin-id", key: "admin" },
        { id: "viewer-id", key: "viewer" },
      ]),
    ).toBe("viewer-id");
  });

  it("falls back to the first role when there is no viewer", () => {
    expect(
      pickDefaultInviteRoleId([
        { id: "admin-id", key: "admin" },
        { id: "editor-id", key: "editor" },
      ]),
    ).toBe("admin-id");
  });

  it("returns an empty string when no roles are visible", () => {
    expect(pickDefaultInviteRoleId([])).toBe("");
  });
});
