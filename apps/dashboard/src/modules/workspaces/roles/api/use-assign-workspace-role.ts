import { useUpdateWorkspaceMemberRole } from "@/modules/workspaces/members/api/use-update-workspace-member-role";

/** Assigns a workspace-scope role by delegating to the existing member-role mutation. */
export const useAssignWorkspaceRole = useUpdateWorkspaceMemberRole;
