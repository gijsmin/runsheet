import type { Db, WorkspaceInvitationEventGrant } from "@runsheet/database";
import { activityLog, users, workspaceInvitations } from "@runsheet/database";
import { and, eq } from "drizzle-orm";
import { normalizeEmail } from "@/modules/auth/helpers/email";
import { hashInvitationToken } from "@/modules/workspaces/invitations/token";

export const INVITE_WORKSPACE_MEMBER_MUTATION = /* GraphQL */ `
  mutation Invite($workspaceId: ID!, $input: InviteWorkspaceMemberInput!) {
    inviteWorkspaceMember(workspaceId: $workspaceId, input: $input) {
      invitation {
        id email status expiresAt
        role { id }
        eventAccessSummary { allEvents specificEventCount }
        eventGrants {
          event { id name status archivedAt deletedAt }
          role { id isDeleted }
          grantedBy { id }
          createdAt
        }
        workspace { id }
        invitedBy { id }
        acceptedBy { id }
      }
      emailSent
    }
  }
`;

export const ACCEPT_WORKSPACE_INVITATION_MUTATION = /* GraphQL */ `
  mutation Accept($input: AcceptWorkspaceInvitationInput!) {
    acceptWorkspaceInvitation(input: $input) {
      id
      status
      user { id }
      role { id }
      workspace { id }
    }
  }
`;

export const REVOKE_WORKSPACE_INVITATION_MUTATION = /* GraphQL */ `
  mutation Revoke($invitationId: ID!) {
    revokeWorkspaceInvitation(invitationId: $invitationId) {
      id status revokedAt
    }
  }
`;

export const LIST_WORKSPACE_INVITATIONS_QUERY = /* GraphQL */ `
  query List(
    $workspaceId: ID!
    $includeAccepted: Boolean
    $includeRevoked: Boolean
  ) {
    workspaceInvitations(
      workspaceId: $workspaceId
      includeAccepted: $includeAccepted
      includeRevoked: $includeRevoked
    ) { id email status }
  }
`;

/** Inserts a workspace invitation row with a known raw token for GraphQL accept flows. */
export const insertInvitationWithToken = async (
  db: Db,
  args: {
    workspaceId: string;
    email: string;
    roleId: string;
    invitedBy: string;
    rawToken: string;
    expiresAt?: Date;
    acceptedAt?: Date | null;
    acceptedBy?: string | null;
    revokedAt?: Date | null;
    eventGrants?: WorkspaceInvitationEventGrant[];
  },
) => {
  const rows = await db
    .insert(workspaceInvitations)
    .values({
      workspaceId: args.workspaceId,
      email: normalizeEmail(args.email),
      roleId: args.roleId,
      invitedBy: args.invitedBy,
      tokenHash: hashInvitationToken(args.rawToken),
      expiresAt:
        args.expiresAt ?? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      acceptedAt: args.acceptedAt ?? null,
      acceptedBy: args.acceptedBy ?? null,
      revokedAt: args.revokedAt ?? null,
      eventGrants: args.eventGrants ?? [],
    })
    .returning();
  const row = rows[0];
  if (!row) throw new Error("insertInvitationWithToken: insert returned none");
  return row;
};

export const getUserEmail = async (db: Db, userId: string): Promise<string> => {
  const rows = await db.select().from(users).where(eq(users.id, userId));
  const email = rows[0]?.email;
  if (!email) throw new Error("getUserEmail: missing user");
  return email;
};

export const countEventMembershipGrantedActivity = async (
  db: Db,
  workspaceId: string,
): Promise<number> => {
  const rows = await db
    .select()
    .from(activityLog)
    .where(
      and(
        eq(activityLog.workspaceId, workspaceId),
        eq(activityLog.type, "event.membership_granted"),
      ),
    );
  return rows.length;
};
