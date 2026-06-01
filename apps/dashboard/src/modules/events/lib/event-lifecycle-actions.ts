import {
  canArchiveEvent,
  canDeleteEvent,
  canRestoreEvent,
} from "@/lib/permissions";

export type EventLifecycleStatus = "ACTIVE" | "ARCHIVED" | "DRAFT";
export type EventLifecycleAction = "archive" | "restore" | "delete";

type SelectEventLifecycleActionsInput = {
  status: EventLifecycleStatus;
  permissions: readonly string[];
};

/** Returns the lifecycle actions available for the current event state. */
export const selectEventLifecycleActions = ({
  status,
  permissions,
}: SelectEventLifecycleActionsInput): EventLifecycleAction[] => {
  const actions: EventLifecycleAction[] = [];

  if (status === "ACTIVE" && canArchiveEvent(permissions)) {
    actions.push("archive");
  }

  if (status === "ARCHIVED" && canRestoreEvent(permissions)) {
    actions.push("restore");
  }

  if (
    (status === "ACTIVE" || status === "ARCHIVED") &&
    canDeleteEvent(permissions)
  ) {
    actions.push("delete");
  }

  return actions;
};
