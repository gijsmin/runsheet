import type { WorkspaceMembershipStatus } from "@generated/resolvers";
import type { WorkspaceMembership } from "@runsheet/database";
import { toGqlWorkspaceMemberStatus } from "../helpers/graphql-enums";

/**
 * Parent shape passed from `myWorkspaces` and `acceptWorkspaceInvitation` to
 * the `WorkspaceMembership` field resolvers. The spec name `WorkspaceMembership`
 * is intentionally separate from the admin-facing `WorkspaceMember` parent so
 * the dashboard surface stays additive over 0001.
 */
export type WorkspaceMembershipParent = {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  status: WorkspaceMembershipStatus;
  joinedAt: Date;
};

/** Maps a workspace-membership DB row to the dashboard-facing parent shape. */
export const toWorkspaceMembershipParent = (
  row: WorkspaceMembership,
): WorkspaceMembershipParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  userId: row.userId,
  roleId: row.roleId,
  status: toGqlWorkspaceMemberStatus(row.status),
  joinedAt: row.joinedAt,
});
