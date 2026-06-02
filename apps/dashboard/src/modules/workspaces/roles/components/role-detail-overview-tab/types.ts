import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";

export type RoleOverviewRole = NonNullable<
  ReturnType<typeof useRoleDetail>["role"]
>;
