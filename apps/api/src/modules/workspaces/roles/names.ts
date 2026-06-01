import type { Repositories, RoleScope } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/** Throws CONFLICT if an active role with the same normalized name already exists. */
export const assertRoleNameAvailable = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    scope: RoleScope;
    name: string;
    excludeId?: string;
  },
): Promise<void> => {
  const normalizedName = args.name.trim().toLowerCase();
  const conflict = await repos.roles.findActiveByNameInWorkspaceAndScope({
    workspaceId: args.workspaceId,
    scope: args.scope,
    normalizedName,
  });
  if (conflict && conflict.id !== args.excludeId) {
    throw new ApiError("CONFLICT", "Role name already exists");
  }
};
