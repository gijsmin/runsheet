type EventAccessPickerRow = {
  event: { id: string };
};

type EventAccessPickerEvent = {
  id: string;
  name: string;
};

type EventAccessPickerRole = {
  id: string;
  name: string;
};

export const getInvitationEventAccessPickerState = <
  TEvent extends EventAccessPickerEvent,
  TRole extends EventAccessPickerRole,
>(args: {
  modeKind: "dialog" | "drawer";
  rows: readonly EventAccessPickerRow[];
  availableEvents: readonly TEvent[];
  eventRoles: readonly TRole[];
  canManageInvitations: boolean;
  drawerPickerOpen: boolean;
  pickerRoleId: string;
}): {
  pickerEvents: TEvent[];
  canShowPicker: boolean;
  pickerVisible: boolean;
  selectedRoleId: string;
  selectedRoleLabel: string;
  showEmptyState: boolean;
  showHeaderToggle: boolean;
} => {
  const grantedEventIds = new Set(args.rows.map((row) => row.event.id));
  const pickerEvents = args.availableEvents.filter(
    (event) => !grantedEventIds.has(event.id),
  );
  const canShowPicker = args.canManageInvitations && pickerEvents.length > 0;
  const pickerVisible =
    canShowPicker && (args.modeKind === "dialog" || args.drawerPickerOpen);
  const selectedRoleId =
    args.pickerRoleId &&
    args.eventRoles.some((role) => role.id === args.pickerRoleId)
      ? args.pickerRoleId
      : args.eventRoles[0]?.id || "";
  const selectedRoleLabel =
    args.eventRoles.find((role) => role.id === selectedRoleId)?.name ?? "";

  return {
    pickerEvents,
    canShowPicker,
    pickerVisible,
    selectedRoleId,
    selectedRoleLabel,
    showEmptyState: args.rows.length === 0 && !pickerVisible,
    showHeaderToggle: args.modeKind === "drawer" && canShowPicker,
  };
};
