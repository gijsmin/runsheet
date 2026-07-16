import type { Repositories, Workspace, WorkspaceMembership } from "../../index";
import { APP_SEED_WORKSPACE } from "./constants";
import type { AppSeedRoles } from "./roles";
import type { AppSeedUsers } from "./users";

export type AppSeedWorkspace = {
  workspace: Workspace;
  memberships: {
    admin: WorkspaceMembership;
    manager: WorkspaceMembership;
    viewer: WorkspaceMembership;
    creator: WorkspaceMembership;
    capture: WorkspaceMembership;
  };
};

/** Seeds the app workspace and its workspace memberships. Safe to rerun. */
export const seedAppWorkspace = async (
  repos: Repositories,
  args: {
    users: AppSeedUsers;
    roles: AppSeedRoles;
  },
): Promise<AppSeedWorkspace> => {
  const workspace = await ensureWorkspace(repos, APP_SEED_WORKSPACE);

  return {
    workspace,
    memberships: {
      admin: await ensureMembership(repos, {
        workspaceId: workspace.id,
        userId: args.users.admin.id,
        roleId: args.roles.owner.id,
      }),
      manager: await ensureMembership(repos, {
        workspaceId: workspace.id,
        userId: args.users.manager.id,
        roleId: args.roles.admin.id,
      }),
      viewer: await ensureMembership(repos, {
        workspaceId: workspace.id,
        userId: args.users.viewer.id,
        roleId: args.roles.workspaceViewer.id,
      }),
      creator: await ensureMembership(repos, {
        workspaceId: workspace.id,
        userId: args.users.creator.id,
        roleId: args.roles.eventCreator.id,
      }),
      capture: await ensureMembership(repos, {
        workspaceId: workspace.id,
        userId: args.users.capture.id,
        roleId: args.roles.admin.id,
      }),
    },
  };
};

const ensureWorkspace = async (
  repos: Repositories,
  args: { name: string; slug: string },
): Promise<Workspace> => {
  const existing = await repos.workspaces.findBySlug(args.slug);
  if (existing) return existing;
  return repos.workspaces.create({
    name: args.name,
    slug: args.slug,
  });
};

const ensureMembership = async (
  repos: Repositories,
  args: { workspaceId: string; userId: string; roleId: string },
): Promise<WorkspaceMembership> => {
  const existing =
    await repos.workspaceMemberships.findActiveByUserAndWorkspace({
      userId: args.userId,
      workspaceId: args.workspaceId,
    });

  if (existing) return existing;

  return repos.workspaceMemberships.create({
    workspaceId: args.workspaceId,
    userId: args.userId,
    roleId: args.roleId,
    status: "active",
    joinedAt: new Date(),
  });
};
