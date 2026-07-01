import { describe, expect, it } from "vitest";
import {
  canEditEventSettings,
  canManageEventSettings,
  canViewWorkspaceSettings,
} from "@/lib/permissions";

describe("workspace permission helpers", () => {
  it("shows settings when the viewer can view the workspace", () => {
    expect(canViewWorkspaceSettings(["workspace.view"])).toBe(true);
    expect(canViewWorkspaceSettings(["workspace.manage_settings"])).toBe(true);
    expect(canViewWorkspaceSettings(["workspace.update"])).toBe(true);
    expect(canViewWorkspaceSettings(["workspace.members.view"])).toBe(false);
  });
});

describe("event nav permission helpers", () => {
  it("shows the Settings nav for event viewers and settings or members managers", () => {
    expect(canManageEventSettings(["event.view"])).toBe(true);
    expect(canManageEventSettings(["event.settings.manage"])).toBe(true);
    expect(canManageEventSettings(["event.members.manage"])).toBe(true);
    expect(
      canManageEventSettings(["event.settings.manage", "event.members.manage"]),
    ).toBe(true);
  });

  it("hides the Settings nav without event view or a manage permission", () => {
    expect(canManageEventSettings([])).toBe(false);
  });

  it("enables General edits only with both event.settings.manage and event.update", () => {
    // The backend authorizes identity/image/date edits with `event.update`; the
    // Settings surface additionally requires `event.settings.manage`, so editing
    // is offered only when the viewer holds both keys.
    expect(
      canEditEventSettings(["event.settings.manage", "event.update"]),
    ).toBe(true);
    expect(canEditEventSettings(["event.settings.manage"])).toBe(false);
    expect(canEditEventSettings(["event.update"])).toBe(false);
    expect(canEditEventSettings([])).toBe(false);
  });
});
