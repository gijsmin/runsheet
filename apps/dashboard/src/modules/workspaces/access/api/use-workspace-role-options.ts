import { useRoleOptions } from "@/modules/workspaces/access/api/use-role-options";

/** Loads active workspace roles for invite and member role controls. */
export const useWorkspaceRoleOptions = (workspaceId: string | null) =>
  useRoleOptions(workspaceId, "WORKSPACE");
