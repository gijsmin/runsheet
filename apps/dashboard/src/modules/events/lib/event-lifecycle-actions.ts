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

  if (status === "ACTIVE" && permissions.includes("event.archive")) {
    actions.push("archive");
  }

  if (status === "ARCHIVED" && permissions.includes("event.restore")) {
    actions.push("restore");
  }

  if (
    (status === "ACTIVE" || status === "ARCHIVED") &&
    permissions.includes("event.delete")
  ) {
    actions.push("delete");
  }

  return actions;
};
