import type { WorkspaceInvitationStatus } from "@generated/resolvers";
import type {
  WorkspaceInvitation,
  WorkspaceInvitationEventGrant,
} from "@runsheet/database";

/**
 * Parent shape passed from invitation query/mutation resolvers to the
 * `WorkspaceInvitation` field resolvers. Carries relation ids resolved lazily
 * via DataLoaders and a precomputed status; never carries `tokenHash`.
 */
export type WorkspaceInvitationParent = {
  id: string;
  workspaceId: string;
  email: string;
  roleId: string;
  invitedByUserId: string;
  acceptedByUserId: string | null;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  status: WorkspaceInvitationStatus;
  createdAt: Date;
  updatedAt: Date;
  eventGrants: WorkspaceInvitationEventGrant[];
};

export type WorkspaceInvitationEventGrantParent = {
  eventId: string;
  roleId: string;
  grantedByUserId: string;
  createdAt: Date;
};

/** Derives the GraphQL invitation status from accepted/revoked/expiry columns. Acceptance beats revocation beats expiry. */
export const getInvitationStatus = (
  row: Pick<WorkspaceInvitation, "acceptedAt" | "revokedAt" | "expiresAt">,
  now: Date = new Date(),
): WorkspaceInvitationStatus => {
  if (row.acceptedAt !== null) return "ACCEPTED";
  if (row.revokedAt !== null) return "REVOKED";
  if (row.expiresAt.getTime() <= now.getTime()) return "EXPIRED";
  return "PENDING";
};

/** Maps a `workspace_invitations` row to the parent shape consumed by the field resolvers. Strips `tokenHash`. */
export const toWorkspaceInvitationParent = (
  row: WorkspaceInvitation,
  now: Date = new Date(),
): WorkspaceInvitationParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  email: row.email,
  roleId: row.roleId,
  invitedByUserId: row.invitedBy,
  acceptedByUserId: row.acceptedBy,
  expiresAt: row.expiresAt,
  acceptedAt: row.acceptedAt,
  revokedAt: row.revokedAt,
  status: getInvitationStatus(row, now),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  eventGrants: row.eventGrants,
});

export const toWorkspaceInvitationEventGrantParent = (
  grant: WorkspaceInvitationEventGrant,
): WorkspaceInvitationEventGrantParent => ({
  eventId: grant.eventId,
  roleId: grant.roleId,
  grantedByUserId: grant.grantedBy,
  createdAt: new Date(grant.grantedAt),
});
