import { roleGrantsAllEvents } from "@runsheet/validation";

export type EventAccessSummary = {
  allEvents: boolean;
  specificEventCount: number;
};

export const workspaceRoleGrantsAllEvents = (
  permissionKeys: readonly string[],
): boolean => roleGrantsAllEvents(permissionKeys);
