import { describe, expect, it } from "vitest";
import { getInvitationEventAccessPickerState } from "@/modules/workspaces/invitations/lib/invitation-event-access-editor-state";

describe("getInvitationEventAccessPickerState", () => {
  const roles = [
    { id: "role-1", name: "Viewer" },
    { id: "role-2", name: "Manager" },
  ] as const;
  const events = [
    { id: "event-1", name: "Opening" },
    { id: "event-2", name: "Closing" },
  ] as const;

  it("shows the dialog picker and removes already granted events", () => {
    expect(
      getInvitationEventAccessPickerState({
        modeKind: "dialog",
        rows: [{ event: { id: "event-1" } }],
        availableEvents: events,
        eventRoles: roles,
        canManageInvitations: true,
        drawerPickerOpen: false,
        pickerRoleId: "role-2",
      }),
    ).toMatchObject({
      pickerEvents: [{ id: "event-2", name: "Closing" }],
      canShowPicker: true,
      pickerVisible: true,
      selectedRoleId: "role-2",
      selectedRoleLabel: "Manager",
      showEmptyState: false,
      showHeaderToggle: false,
    });
  });

  it("keeps the drawer picker hidden until opened and falls back to the first role", () => {
    expect(
      getInvitationEventAccessPickerState({
        modeKind: "drawer",
        rows: [],
        availableEvents: events,
        eventRoles: roles,
        canManageInvitations: true,
        drawerPickerOpen: false,
        pickerRoleId: "missing",
      }),
    ).toMatchObject({
      pickerVisible: false,
      selectedRoleId: "role-1",
      selectedRoleLabel: "Viewer",
      showEmptyState: true,
      showHeaderToggle: true,
    });
  });

  it("hides picker affordances when invitations cannot be managed", () => {
    expect(
      getInvitationEventAccessPickerState({
        modeKind: "dialog",
        rows: [],
        availableEvents: events,
        eventRoles: roles,
        canManageInvitations: false,
        drawerPickerOpen: true,
        pickerRoleId: "",
      }),
    ).toMatchObject({
      canShowPicker: false,
      pickerVisible: false,
      showEmptyState: true,
      showHeaderToggle: false,
    });
  });
});
