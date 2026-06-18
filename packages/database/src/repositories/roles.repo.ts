import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { RoleScope } from "../enums";
import { throwRepoInvariant } from "../errors";
import { type NewRole, type Role, roles } from "../schema/roles";
import type { DbClient } from "../types";

export type CreateCustomRoleInput = {
  workspaceId: string;
  scope: RoleScope;
  name: string;
  description?: string | null;
  permissions: string[];
};

export type UpdateCustomRoleInput = Partial<
  Pick<NewRole, "name" | "description">
>;

export type RolesRepository = ReturnType<typeof createRolesRepository>;

/** Repository factory for the `roles` table. */
export const createRolesRepository = (db: DbClient) => ({
  /** Finds a system role by its `(scope, key)` tuple; returns null when missing. */
  findByScopeAndKey: (params: {
    scope: RoleScope;
    key: string;
  }): Promise<Role | null> =>
    db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.scope, params.scope),
          eq(roles.key, params.key),
          eq(roles.isSystem, true),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds any role (system or custom) by id; returns null when missing. */
  findById: (id: string): Promise<Role | null> =>
    db
      .select()
      .from(roles)
      .where(eq(roles.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a non-deleted role by id when it is system-visible or owned by the workspace. */
  findActiveVisibleByIdForWorkspace: (args: {
    id: string;
    workspaceId: string;
  }): Promise<Role | null> =>
    db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.id, args.id),
          isNull(roles.deletedAt),
          or(eq(roles.isSystem, true), eq(roles.workspaceId, args.workspaceId)),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds roles by id; returns matching rows in no particular order. */
  findByIds: (args: { ids: readonly string[] }): Promise<Role[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(roles)
      .where(inArray(roles.id, [...args.ids]));
  },

  /** Lists system roles plus the workspace's custom roles, excluding deleted custom roles by default. */
  listVisibleToWorkspace: (options: {
    workspaceId: string;
    scope?: RoleScope;
    includeDeleted?: boolean;
  }): Promise<Role[]> => {
    const { workspaceId, scope, includeDeleted = false } = options;
    const ownership = or(
      eq(roles.isSystem, true),
      eq(roles.workspaceId, workspaceId),
    );
    const filters = ownership ? [ownership] : [];
    if (!includeDeleted) filters.push(isNull(roles.deletedAt));
    if (scope) filters.push(eq(roles.scope, scope));
    return db
      .select()
      .from(roles)
      .where(and(...filters));
  },

  /** Inserts a custom (non-system) role for a workspace. */
  createCustom: (input: CreateCustomRoleInput): Promise<Role> =>
    db
      .insert(roles)
      .values({
        workspaceId: input.workspaceId,
        scope: input.scope,
        key: null,
        name: input.name,
        description: input.description ?? null,
        permissions: input.permissions,
        isSystem: false,
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "roles",
            "createCustom",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Updates a custom role's name/description; system roles are excluded by the SQL predicate. */
  updateCustom: (id: string, input: UpdateCustomRoleInput): Promise<Role> => {
    const patch: Partial<NewRole> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    return db
      .update(roles)
      .set(patch)
      .where(
        and(
          eq(roles.id, id),
          eq(roles.isSystem, false),
          isNull(roles.deletedAt),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "roles",
            "updateCustom",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Deletes a custom role (sets `deletedAt`); system roles are excluded by the SQL predicate. */
  setDeletedAt: (id: string, deletedAt: Date): Promise<Role> =>
    db
      .update(roles)
      .set({ deletedAt, updatedAt: new Date() })
      .where(and(eq(roles.id, id), eq(roles.isSystem, false)))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "roles",
            "setDeletedAt",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Clears `deletedAt` on a custom role; system roles are excluded by the SQL predicate. */
  clearDeletedAt: (id: string): Promise<Role> =>
    db
      .update(roles)
      .set({ deletedAt: null, updatedAt: new Date() })
      .where(and(eq(roles.id, id), eq(roles.isSystem, false)))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "roles",
            "clearDeletedAt",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Replaces a role's permission array without validating the permission keys. */
  updatePermissions: (id: string, permissions: string[]): Promise<Role> =>
    db
      .update(roles)
      .set({ permissions, updatedAt: new Date() })
      .where(
        and(
          eq(roles.id, id),
          eq(roles.isSystem, false),
          isNull(roles.deletedAt),
        ),
      )
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "roles",
            "updatePermissions",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Finds an active custom role by case-insensitive name within a workspace and scope; excludes deleted rows. */
  findActiveByNameInWorkspaceAndScope: (params: {
    workspaceId: string;
    scope: RoleScope;
    normalizedName: string;
  }): Promise<Role | null> =>
    db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.workspaceId, params.workspaceId),
          eq(roles.scope, params.scope),
          eq(roles.isSystem, false),
          isNull(roles.deletedAt),
          sql`lower(${roles.name}) = ${params.normalizedName}`,
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),
});
