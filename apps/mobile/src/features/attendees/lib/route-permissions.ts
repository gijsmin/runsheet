export type AttendeeRouteAction = "create" | "edit";

const REQUIRED_PERMISSION: Record<AttendeeRouteAction, string> = {
  create: "attendee.create",
  edit: "attendee.update",
};

export const canOpenAttendeeRoute = (
  permissions: readonly string[],
  action: AttendeeRouteAction,
): boolean => permissions.includes(REQUIRED_PERMISSION[action]);
