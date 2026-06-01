import type { RoleResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { toEventMembershipParent } from "@/modules/events/memberships/mapper";
import { toWorkspaceInvitationParent } from "../invitations/mapper";
import { requireWorkspacePermission } from "../members/access";
import { toWorkspaceMemberParent } from "../members/mapper";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 50;

/** Field resolvers for workspace-isolated Role assignment reads. */
export const roleFieldResolvers: RoleResolvers = {
  assignedMemberCount: async (parent, _args, ctx) => {
    const workspaceId = requireRoleWorkspaceContext(parent.workspaceContextId);
    await requireWorkspacePermission(ctx, workspaceId, "workspace.roles.view");
    return ctx.loaders.roleAssignedCount.load({
      workspaceId,
      roleId: parent.id,
      scope: parent.scope,
    });
  },
  assignedMembers: async (parent, args, ctx) => {
    const workspaceId = requireRoleWorkspaceContext(parent.workspaceContextId);
    await requireWorkspacePermission(ctx, workspaceId, "workspace.roles.view");
    if (parent.scope !== "WORKSPACE") return emptyConnection();

    const page = await ctx.repos.workspaceMemberships.listByWorkspaceAndRole({
      workspaceId,
      roleId: parent.id,
      first: normalizeFirst(args.first),
      after: args.after ?? null,
    });

    return {
      edges: page.rows.map((row, index) => ({
        cursor: page.cursors[index] ?? "",
        node: toWorkspaceMemberParent(row),
      })),
      pageInfo: {
        hasNextPage: page.hasNextPage,
        endCursor: page.endCursor,
      },
      totalCount: page.totalCount,
    };
  },
  assignedEventMemberships: async (parent, args, ctx) => {
    const workspaceId = requireRoleWorkspaceContext(parent.workspaceContextId);
    await requireWorkspacePermission(ctx, workspaceId, "workspace.roles.view");
    if (parent.scope !== "EVENT") return emptyConnection();

    const page = await ctx.repos.eventMemberships.listByWorkspaceAndRole({
      workspaceId,
      roleId: parent.id,
      first: normalizeFirst(args.first),
      after: args.after ?? null,
    });

    return {
      edges: page.rows.map((row, index) => ({
        cursor: page.cursors[index] ?? "",
        node: toEventMembershipParent(row),
      })),
      pageInfo: {
        hasNextPage: page.hasNextPage,
        endCursor: page.endCursor,
      },
      totalCount: page.totalCount,
    };
  },
  assignedInvitations: async (parent, args, ctx) => {
    const workspaceId = requireRoleWorkspaceContext(parent.workspaceContextId);
    await requireWorkspacePermission(ctx, workspaceId, "workspace.roles.view");
    if (parent.scope !== "WORKSPACE") return emptyConnection();

    const page =
      await ctx.repos.workspaceInvitations.listOpenByWorkspaceAndRole({
        workspaceId,
        roleId: parent.id,
        first: normalizeFirst(args.first),
        after: args.after ?? null,
      });

    return {
      edges: page.rows.map((row, index) => ({
        cursor: page.cursors[index] ?? "",
        node: toWorkspaceInvitationParent(row),
      })),
      pageInfo: {
        hasNextPage: page.hasNextPage,
        endCursor: page.endCursor,
      },
      totalCount: page.totalCount,
    };
  },
};

const normalizeFirst = (first: number | null | undefined): number => {
  if (!first) return DEFAULT_PAGE_SIZE;
  return Math.min(Math.max(first, 1), MAX_PAGE_SIZE);
};

const emptyConnection = () => ({
  edges: [],
  pageInfo: {
    hasNextPage: false,
    endCursor: null,
  },
  totalCount: 0,
});

const requireRoleWorkspaceContext = (
  workspaceContextId: string | null,
): string => {
  if (!workspaceContextId) {
    throw new ApiError("FORBIDDEN", "Role workspace context is required");
  }
  return workspaceContextId;
};
