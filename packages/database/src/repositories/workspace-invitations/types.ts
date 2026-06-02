import type {
  NewWorkspaceInvitation,
  WorkspaceInvitation,
} from "../../schema/workspace-invitations";

export type CreateInvitationInput = Pick<
  NewWorkspaceInvitation,
  "workspaceId" | "email" | "roleId" | "tokenHash" | "invitedBy" | "expiresAt"
> &
  Partial<Pick<NewWorkspaceInvitation, "id" | "eventGrants">>;

export type WorkspaceInvitationConnectionPage = {
  rows: WorkspaceInvitation[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
  cursors: string[];
};
