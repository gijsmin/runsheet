import type { QueryResolvers } from "@generated/resolvers";
import { PERMISSION_CATALOG } from "@runsheet/auth/permissions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";

/** Returns the global permission catalog after verifying workspace access. */
export const permissionCatalogResolver: NonNullable<
  QueryResolvers["permissionCatalog"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.permissions.view",
  );
  return PERMISSION_CATALOG.map((entry) => ({
    key: entry.key,
    label: entry.label,
    description: entry.description,
    category: entry.category,
  }));
};
