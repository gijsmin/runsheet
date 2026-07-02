import { useRoleOptions } from "@/modules/workspaces/access/api/use-role-options";

/** Loads active event roles for per-event access controls. */
export const useEventRoleOptions = (workspaceId: string | null) =>
  useRoleOptions(workspaceId, "EVENT");
