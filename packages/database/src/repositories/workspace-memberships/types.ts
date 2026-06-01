import type { NewWorkspaceMembership, WorkspaceMembership } from "../../schema";

export type CreateMembershipInput = Pick<
  NewWorkspaceMembership,
  "workspaceId" | "userId" | "roleId" | "status" | "joinedAt"
> &
  Partial<Pick<NewWorkspaceMembership, "invitedBy">>;

export type WorkspaceMembershipEventAccessRow = {
  workspaceMembershipId: string;
  permissions: string[];
  specificEventCount: number;
};

export type WorkspaceRoleAssignmentKey = {
  workspaceId: string;
  roleId: string;
};

export type WorkspaceMembershipConnectionPage = {
  rows: WorkspaceMembership[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
  cursors: string[];
};
