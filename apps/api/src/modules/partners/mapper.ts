import type { PartnerStatus, PartnerType } from "@generated/resolvers";
import type { Partner } from "@runsheet/database";
import { toGqlPartnerStatus, toGqlPartnerType } from "./helpers/graphql-enums";

/**
 * GraphQL parent for the `Partner` type. Carries `workspaceId` internally so
 * field resolvers (e.g. `contacts`) can re-check workspace-scoped permissions;
 * the GraphQL schema does not expose workspace, `archivedAt`, or `deletedAt`.
 */
export type PartnerParent = {
  id: string;
  workspaceId: string;
  name: string;
  type: PartnerType;
  status: PartnerStatus;
  website: string | null;
  emailDomain: string | null;
  phone: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps a `partners` row (snake_case enums) to the GraphQL parent shape. */
export const toPartnerParent = (row: Partner): PartnerParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  name: row.name,
  type: toGqlPartnerType(row.type),
  status: toGqlPartnerStatus(row.status),
  website: row.website,
  emailDomain: row.emailDomain,
  phone: row.phone,
  notes: row.notes,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
