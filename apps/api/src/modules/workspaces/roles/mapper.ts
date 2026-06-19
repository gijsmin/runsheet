import {
  PERMISSION_CATALOG,
  type PermissionCatalogEntry,
} from "@runsheet/auth/permissions";
import type { Role } from "@runsheet/database";
import { toGqlRoleScope } from "../helpers/graphql-enums";

const CATALOG_BY_KEY: ReadonlyMap<string, PermissionCatalogEntry> = new Map(
  PERMISSION_CATALOG.map((entry) => [entry.key, entry]),
);

/**
 * Parent shape for `Role` resolvers. The workspace context is intentionally
 * carried separately from `roles.workspace_id` because system roles are shared
 * rows and must still resolve assigned counts only inside the verified
 * workspace that exposed them.
 */
export type RoleParent = {
  id: string;
  workspaceContextId: string | null;
  scope: "WORKSPACE" | "EVENT";
  isSystem: boolean;
  key: string | null;
  name: string;
  description: string | null;
  permissions: PermissionParent[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type PermissionParent = {
  key: string;
  label: string;
  description: string;
  category: string;
};

/** Maps a role DB row to its GraphQL representation, resolving permission keys against the catalog. Unknown keys are filtered out. */
export const toGraphQLRole = (
  row: Role,
  options?: { workspaceContextId?: string | null },
): RoleParent => {
  const permissions = row.permissions
    .map((key) => CATALOG_BY_KEY.get(key))
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined)
    .map((entry) => ({
      key: entry.key,
      label: entry.label,
      description: entry.description,
      category: entry.category,
    }));

  return {
    id: row.id,
    workspaceContextId: options?.workspaceContextId ?? row.workspaceId ?? null,
    scope: toGqlRoleScope(row.scope),
    isSystem: row.isSystem,
    key: row.key,
    name: row.name,
    description: row.description,
    permissions,
    isDeleted: row.deletedAt !== null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};
