import { roleGrantsAllEvents } from "@runsheet/validation";

type RoleLike = {
  permissions?: readonly { key: string }[] | null;
};

/**
 * True when the supplied workspace role grants workspace-wide event access via
 * any operational event permission. Drives the invite dialog's read-only
 * "All events" branch.
 */
export const roleCollapsesToAllEvents = (role: RoleLike): boolean =>
  roleGrantsAllEvents((role.permissions ?? []).map((entry) => entry.key));
