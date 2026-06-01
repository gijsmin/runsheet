import { describe, expect, it } from "vitest";
import { roleCollapsesToAllEvents } from "./all-events-collapse";

describe("roleCollapsesToAllEvents", () => {
  it("returns true when at least one operational event permission is present", () => {
    expect(
      roleCollapsesToAllEvents({
        permissions: [
          { key: "event.members.manage" },
          { key: "workspace.view" },
        ],
      }),
    ).toBe(true);
  });

  it("returns false for a role with no operational event permissions", () => {
    expect(
      roleCollapsesToAllEvents({
        permissions: [{ key: "workspace.view" }, { key: "workspace.update" }],
      }),
    ).toBe(false);
  });

  it("returns false for an empty permissions array", () => {
    expect(roleCollapsesToAllEvents({ permissions: [] })).toBe(false);
  });

  it("returns false for a role with neither permissions nor permissionKeys", () => {
    expect(roleCollapsesToAllEvents({})).toBe(false);
  });

  it("works for the permissionKeys shape (flat list)", () => {
    expect(roleCollapsesToAllEvents({ permissionKeys: ["event.view"] })).toBe(
      true,
    );
    expect(
      roleCollapsesToAllEvents({ permissionKeys: ["workspace.members.view"] }),
    ).toBe(false);
  });

  it("accepts every documented operational event permission", () => {
    const keys = [
      "event.view",
      "event.update",
      "event.archive",
      "event.restore",
      "event.delete",
      "event.settings.manage",
      "event.members.manage",
      "event.activity.view",
    ];
    for (const key of keys) {
      expect(roleCollapsesToAllEvents({ permissionKeys: [key] })).toBe(true);
    }
  });
});
