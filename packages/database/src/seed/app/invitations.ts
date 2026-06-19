import {
  hashInvitationToken,
  INVITATION_EXPIRY_DAYS,
} from "@runsheet/auth/hashing";
import type { Repositories, WorkspaceInvitation } from "../../index";
import {
  APP_SEED_INVITATION_EMAILS,
  APP_SEED_INVITATION_IDS,
  APP_SEED_INVITATION_TOKENS,
} from "./constants";
import type { AppSeedRoles } from "./roles";
import type { AppSeedUsers } from "./users";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type AppSeedInvitations = {
  pending: WorkspaceInvitation;
  revoked: WorkspaceInvitation;
  expired: WorkspaceInvitation;
  pendingRawToken: string;
};

/** Seeds the app workspace invitations (pending, revoked, expired). Safe to rerun; never resets prior state. */
export const seedAppInvitations = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    users: AppSeedUsers;
    roles: AppSeedRoles;
    tokenSecret: string;
  },
): Promise<AppSeedInvitations> => {
  const now = new Date();
  const futureExpiresAt = new Date(
    now.getTime() + INVITATION_EXPIRY_DAYS * MS_PER_DAY,
  );
  const pastExpiresAt = new Date(now.getTime() - MS_PER_DAY);

  const pending = await ensurePendingInvitation(repos, {
    workspaceId: args.workspaceId,
    invitedBy: args.users.admin.id,
    roleId: args.roles.admin.id,
    expiresAt: futureExpiresAt,
    tokenSecret: args.tokenSecret,
  });

  const revoked = await ensureRevokedInvitation(repos, {
    workspaceId: args.workspaceId,
    invitedBy: args.users.admin.id,
    roleId: args.roles.admin.id,
    expiresAt: futureExpiresAt,
    revokedAt: pastExpiresAt,
    tokenSecret: args.tokenSecret,
  });

  const expired = await ensureExpiredInvitation(repos, {
    workspaceId: args.workspaceId,
    invitedBy: args.users.admin.id,
    roleId: args.roles.admin.id,
    expiresAt: pastExpiresAt,
    tokenSecret: args.tokenSecret,
  });

  return {
    pending,
    revoked,
    expired,
    pendingRawToken: APP_SEED_INVITATION_TOKENS.pending,
  };
};

const ensurePendingInvitation = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    invitedBy: string;
    roleId: string;
    expiresAt: Date;
    tokenSecret: string;
  },
): Promise<WorkspaceInvitation> => {
  const existing = await repos.workspaceInvitations.findById(
    APP_SEED_INVITATION_IDS.pending,
  );
  if (existing) return existing;

  return repos.workspaceInvitations.create({
    id: APP_SEED_INVITATION_IDS.pending,
    workspaceId: args.workspaceId,
    email: APP_SEED_INVITATION_EMAILS.pending,
    roleId: args.roleId,
    tokenHash: hashInvitationToken(
      APP_SEED_INVITATION_TOKENS.pending,
      args.tokenSecret,
    ),
    invitedBy: args.invitedBy,
    expiresAt: args.expiresAt,
  });
};

const ensureRevokedInvitation = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    invitedBy: string;
    roleId: string;
    expiresAt: Date;
    revokedAt: Date;
    tokenSecret: string;
  },
): Promise<WorkspaceInvitation> => {
  const existing = await repos.workspaceInvitations.findById(
    APP_SEED_INVITATION_IDS.revoked,
  );
  if (existing) return existing;

  const created = await repos.workspaceInvitations.create({
    id: APP_SEED_INVITATION_IDS.revoked,
    workspaceId: args.workspaceId,
    email: APP_SEED_INVITATION_EMAILS.revoked,
    roleId: args.roleId,
    tokenHash: hashInvitationToken(
      APP_SEED_INVITATION_TOKENS.revoked,
      args.tokenSecret,
    ),
    invitedBy: args.invitedBy,
    expiresAt: args.expiresAt,
  });

  return repos.workspaceInvitations.markRevoked({
    id: created.id,
    revokedAt: args.revokedAt,
  });
};

const ensureExpiredInvitation = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    invitedBy: string;
    roleId: string;
    expiresAt: Date;
    tokenSecret: string;
  },
): Promise<WorkspaceInvitation> => {
  const existing = await repos.workspaceInvitations.findById(
    APP_SEED_INVITATION_IDS.expired,
  );
  if (existing) return existing;

  return repos.workspaceInvitations.create({
    id: APP_SEED_INVITATION_IDS.expired,
    workspaceId: args.workspaceId,
    email: APP_SEED_INVITATION_EMAILS.expired,
    roleId: args.roleId,
    tokenHash: hashInvitationToken(
      APP_SEED_INVITATION_TOKENS.expired,
      args.tokenSecret,
    ),
    invitedBy: args.invitedBy,
    expiresAt: args.expiresAt,
  });
};
