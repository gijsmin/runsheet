import type {
  Repositories,
  Role,
  WorkspaceMembership,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertFound, assertWorkspaceActive } from "../helpers/assertions";

export type MembershipAccess = {
  membership: WorkspaceMembership;
  role: Role;
  permissionKeys: Set<string>;
};

export type WorkspaceAccessOptions = {
  allowDeactivated?: boolean;
};

/** Returns workspace access when it includes the required permission, otherwise throws. */
export function assertWorkspaceAccessPermission<
  TAccess extends { permissionKeys: Set<string> },
>(access: TAccess | null, requiredKey: string): asserts access is TAccess {
  if (!access) {
    throw new ApiError("FORBIDDEN", "Not a member of this workspace");
  }
  if (!access.permissionKeys.has(requiredKey)) {
    throw new ApiError("FORBIDDEN", "Missing permission", {
      details: { permission: requiredKey },
    });
  }
}

/** Asserts the caller is using the workspace Owner system role, not only an equivalent permission set. */
export const assertWorkspaceOwnerSystemRole = (
  access: Pick<MembershipAccess, "role">,
): void => {
  if (
    access.role.scope !== "workspace" ||
    !access.role.isSystem ||
    access.role.key !== "owner"
  ) {
    throw new ApiError("FORBIDDEN", "Only the workspace Owner can do this");
  }
};

/** Resolves active membership and rejects deactivated workspaces unless explicitly allowed for restore. */
export const resolveMembershipAccess = async (
  repos: Repositories,
  userId: string,
  workspaceId: string,
  opts: WorkspaceAccessOptions = {},
): Promise<MembershipAccess | null> => {
  const membership =
    await repos.workspaceMemberships.findActiveByUserAndWorkspace({
      userId,
      workspaceId,
    });
  if (!membership) return null;

  const workspace = await repos.workspaces.findById(workspaceId);
  if (opts.allowDeactivated === true) {
    assertFound(workspace, "Workspace not found");
  } else {
    assertWorkspaceActive(workspace);
  }

  const role = await repos.roles.findById(membership.roleId);
  if (!role || role.deletedAt !== null) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Membership role could not be resolved",
    );
  }

  return {
    membership,
    role,
    permissionKeys: new Set(role.permissions),
  };
};

export const resolveGraphQLMembershipAccess = async (
  ctx: GraphQLContext,
  userId: string,
  workspaceId: string,
  opts: WorkspaceAccessOptions = {},
): Promise<MembershipAccess | null> => {
  const membership =
    await ctx.loaders.workspaceMembershipByUserAndWorkspace.load({
      userId,
      workspaceId,
    });
  if (!membership) return null;

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  if (opts.allowDeactivated === true) {
    assertFound(workspace, "Workspace not found");
  } else {
    assertWorkspaceActive(workspace);
  }

  const role = await ctx.loaders.roleById.load(membership.roleId);
  if (!role || role.deletedAt !== null) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Membership role could not be resolved",
    );
  }

  return {
    membership,
    role,
    permissionKeys: new Set(role.permissions),
  };
};

/** Authenticates and asserts a workspace-scoped permission; `allowDeactivated` is for restore/deactivate callers that need to act on deactivated workspaces. */
export const requireWorkspacePermission = async (
  ctx: GraphQLContext,
  workspaceId: string,
  requiredKey: string,
  opts: WorkspaceAccessOptions = {},
): Promise<MembershipAccess> => {
  requireAuth(ctx);

  const access = ctx.loaders
    ? await resolveGraphQLMembershipAccess(ctx, ctx.user.id, workspaceId, opts)
    : await resolveMembershipAccess(ctx.repos, ctx.user.id, workspaceId, opts);
  if (!access) {
    throw new ApiError("NOT_FOUND", "Workspace not found");
  }
  assertWorkspaceAccessPermission(access, requiredKey);
  return access;
};
