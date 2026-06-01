import type { WorkspaceInvitationStatus } from "@generated/resolvers";
import type { WorkspaceInvitation } from "@runsheet/database";
import { getInvitationStatus } from "@/modules/workspaces/invitations/mapper";

/**
 * Parent shape for the public-preview `WorkspaceInvitationPreview` type
 * returned by `invitationByToken`. Carries relation ids resolved lazily via
 * loaders. Never includes the raw token, the token hash, or admin-only
 * timestamps (`acceptedAt`, `revokedAt`, etc.).
 */
export type WorkspaceInvitationPreviewParent = {
  id: string;
  workspaceId: string;
  email: string;
  roleId: string;
  invitedByUserId: string;
  expiresAt: Date;
  status: WorkspaceInvitationStatus;
};

/** Maps a `workspace_invitations` row to the narrow public preview parent shape. */
export const toWorkspaceInvitationPreviewParent = (
  row: WorkspaceInvitation,
  now: Date = new Date(),
): WorkspaceInvitationPreviewParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  email: row.email,
  roleId: row.roleId,
  invitedByUserId: row.invitedBy,
  expiresAt: row.expiresAt,
  status: getInvitationStatus(row, now),
});
