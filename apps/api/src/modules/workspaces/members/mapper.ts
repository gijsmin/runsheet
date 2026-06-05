import type { WorkspaceMembershipStatus } from "@generated/resolvers";
import type { WorkspaceMembership } from "@runsheet/database";
import { toGqlWorkspaceMemberStatus } from "../helpers/graphql-enums";

/**
 * Parent shape passed from workspace-member query/mutation resolvers to the
 * `WorkspaceMember` field resolvers. Scalars are already in GraphQL form;
 * object relations (`workspace`, `user`, `role`, `invitedBy`) are resolved by
 * field resolvers from `workspaceId`/`userId`/`roleId`/`invitedById`.
 */
export type WorkspaceMemberParent = {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  invitedById: string | null;
  status: WorkspaceMembershipStatus;
  /** Optional free-text job title / team for the member. */
  title: string | null;
  joinedAt: Date;
  removedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Maps a workspace-membership DB row to the parent shape consumed by the field resolvers. */
export const toWorkspaceMemberParent = (
  row: WorkspaceMembership,
): WorkspaceMemberParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  userId: row.userId,
  roleId: row.roleId,
  invitedById: row.invitedBy,
  status: toGqlWorkspaceMemberStatus(row.status),
  title: row.title,
  joinedAt: row.joinedAt,
  removedAt: row.removedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
