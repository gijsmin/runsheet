import type { WorkspaceStartOfWeek } from "@generated/resolvers";
import type { Workspace } from "@runsheet/database";
import { toGqlWorkspaceStartOfWeek } from "../helpers/graphql-enums";

/**
 * Parent shape passed to `Workspace` field resolvers. Scalar columns are
 * already in their GraphQL form; `role` and `permissions` are
 * resolved per-request from `ctx.user.id` + `id` by field resolvers.
 */
export type WorkspaceParent = {
  id: string;
  name: string;
  slug: string;
  logoFileId: string | null;
  defaultTimezone: string | null;
  defaultLocale: string | null;
  startOfWeek: WorkspaceStartOfWeek | null;
  deactivatedAt: Date | null;
  deactivatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps a workspace DB row to the parent shape consumed by the field resolvers. */
export const toGraphQLWorkspace = (row: Workspace): WorkspaceParent => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  logoFileId: row.logoFileId,
  defaultTimezone: row.defaultTimezone,
  defaultLocale: row.defaultLocale,
  startOfWeek: row.startOfWeek
    ? toGqlWorkspaceStartOfWeek(row.startOfWeek)
    : null,
  deactivatedAt: row.deactivatedAt,
  deactivatedBy: row.deactivatedBy,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
