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

  it("returns false for empty or missing permissions", () => {
    expect(roleCollapsesToAllEvents({ permissions: [] })).toBe(false);
    expect(roleCollapsesToAllEvents({})).toBe(false);
  });
});
