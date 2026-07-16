import type { Repositories, Role, RoleScope } from "../../index";

export type AppSeedRoles = {
  owner: Role;
  admin: Role;
  workspaceViewer: Role;
  eventCreator: Role;
  eventManager: Role;
  eventViewer: Role;
  eventCheckinStaff: Role;
};

/** Resolves all system roles required by the app seed dataset. */
export const resolveAppSeedRoles = async (
  repos: Repositories,
): Promise<AppSeedRoles> => ({
  owner: await resolveRequiredRole(repos, { scope: "workspace", key: "owner" }),
  admin: await resolveRequiredRole(repos, { scope: "workspace", key: "admin" }),
  workspaceViewer: await resolveRequiredRole(repos, {
    scope: "workspace",
    key: "viewer",
  }),
  eventCreator: await resolveRequiredRole(repos, {
    scope: "workspace",
    key: "event_creator",
  }),
  eventManager: await resolveRequiredRole(repos, {
    scope: "event",
    key: "event_manager",
  }),
  eventViewer: await resolveRequiredRole(repos, {
    scope: "event",
    key: "viewer",
  }),
  eventCheckinStaff: await resolveRequiredRole(repos, {
    scope: "event",
    key: "checkin_staff",
  }),
});

const resolveRequiredRole = async (
  repos: Repositories,
  args: { scope: RoleScope; key: string },
): Promise<Role> => {
  const role = await repos.roles.findByScopeAndKey(args);
  if (!role) {
    throw new Error(
      `Required system role missing: scope="${args.scope}" key="${args.key}". Run seedSystemData first.`,
    );
  }
  return role;
};
