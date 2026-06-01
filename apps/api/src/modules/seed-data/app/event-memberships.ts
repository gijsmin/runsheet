import type { Repositories } from "@runsheet/database";

/** Seeds event memberships for the app dataset. Safe to rerun. */
export const seedAppEventMemberships = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    activeEventId: string;
    managerMembershipId: string;
    viewerMembershipId: string;
    eventManagerRoleId: string;
    eventViewerRoleId: string;
    createdBy: string;
  },
): Promise<void> => {
  await ensureEventMembership(repos, {
    workspaceId: args.workspaceId,
    eventId: args.activeEventId,
    workspaceMembershipId: args.managerMembershipId,
    roleId: args.eventManagerRoleId,
    createdBy: args.createdBy,
  });

  await ensureEventMembership(repos, {
    workspaceId: args.workspaceId,
    eventId: args.activeEventId,
    workspaceMembershipId: args.viewerMembershipId,
    roleId: args.eventViewerRoleId,
    createdBy: args.createdBy,
  });
};

const ensureEventMembership = async (
  repos: Repositories,
  args: {
    workspaceMembershipId: string;
    eventId: string;
    roleId: string;
    workspaceId: string;
    createdBy: string;
  },
): Promise<void> => {
  const exists = await repos.eventMemberships.existsByMembershipEventRole({
    workspaceMembershipId: args.workspaceMembershipId,
    eventId: args.eventId,
    roleId: args.roleId,
  });

  if (exists) return;

  await repos.eventMemberships.create({
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    workspaceMembershipId: args.workspaceMembershipId,
    roleId: args.roleId,
    createdBy: args.createdBy,
  });
};
