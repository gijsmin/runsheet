import type {
  WorkspaceMemberActivityFilterInput,
  WorkspaceMemberResolvers,
} from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { loadRequired } from "@/core/graphql/loaders/required";
import { redactCustomFieldAuditForViewer } from "@/modules/activity/helpers/custom-field-audit-redaction";
import { toActivityLogEntryParent } from "@/modules/activity/mapper";
import { toAuthUser } from "@/modules/auth/mapper";
import { toEventMembershipParent } from "@/modules/events/memberships/mapper";
import { toUser } from "@/modules/users/mapper";
import { toGraphQLRole } from "../roles/mapper";
import { toGraphQLWorkspace } from "../workspace/mapper";
import { requireWorkspacePermission } from "./access";

const DEFAULT_ACTIVITY_PAGE_SIZE = 25;
const MAX_ACTIVITY_PAGE_SIZE = 50;
const MAX_ACTIVITY_FILTER_VALUES = 50;
const MAX_ACTIVITY_QUERY_LENGTH = 120;

/**
 * Field resolvers for `WorkspaceMember`. The parent is `WorkspaceMemberParent`
 * (declared via codegen `mappers` config); these resolvers read the relation
 * ids it carries and hydrate them via DataLoaders.
 */
export const workspaceMemberFieldResolvers: WorkspaceMemberResolvers = {
  workspace: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.workspaceById.load(parent.workspaceId),
      "Workspace could not be resolved",
    ).then(toGraphQLWorkspace),
  user: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.userById.load(parent.userId),
      "User could not be resolved",
    ).then((row) => toUser(toAuthUser(row))),
  role: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.roleById.load(parent.roleId),
      "Workspace member role could not be resolved",
    ).then((row) =>
      toGraphQLRole(row, { workspaceContextId: parent.workspaceId }),
    ),
  invitedBy: async (parent, _args, ctx) => {
    if (!parent.invitedById) return null;
    const row = await ctx.loaders.userById.load(parent.invitedById);
    return row ? toUser(toAuthUser(row)) : null;
  },
  eventAccessSummary: async (parent, _args, ctx) => {
    await requireWorkspacePermission(
      ctx,
      parent.workspaceId,
      "workspace.members.view",
    );
    return ctx.loaders.eventAccessSummaryByMembershipId.load(parent.id);
  },
  eventMemberships: async (parent, _args, ctx) => {
    await requireWorkspacePermission(
      ctx,
      parent.workspaceId,
      "workspace.members.view",
    );
    const rows = await ctx.loaders.eventMembershipsByMembershipId.load(
      parent.id,
    );
    return rows
      .filter((row) => row.workspaceId === parent.workspaceId)
      .map(toEventMembershipParent);
  },
  activity: async (parent, args, ctx) => {
    await requireWorkspacePermission(
      ctx,
      parent.workspaceId,
      "workspace.members.view",
    );
    const targetUser = await loadRequired(
      ctx.loaders.userById.load(parent.userId),
      "Workspace member user could not be resolved",
    );

    const page = await ctx.repos.activityLog.listForMemberActivityPage({
      workspaceId: parent.workspaceId,
      memberId: parent.id,
      memberUserId: parent.userId,
      memberEmail: targetUser.email,
      viewerId: ctx.user?.id ?? "",
      first: normalizeActivityFirst(args.first),
      after: args.after ?? null,
      filter: normalizeActivityFilter(args.filter),
    });

    // A member's actions can include attendee custom-field edits; redact their
    // values for viewers without `guestlist.custom_fields.view` on the event.
    const rows = await redactCustomFieldAuditForViewer(
      ctx,
      parent.workspaceId,
      page.rows,
    );

    return {
      edges: rows.map((row, index) => ({
        cursor: page.cursors[index] ?? "",
        node: toActivityLogEntryParent(row),
      })),
      pageInfo: {
        hasNextPage: page.hasNextPage,
        endCursor: page.endCursor,
      },
      totalCount: page.totalCount,
    };
  },
};

const normalizeActivityFirst = (first: number | null | undefined): number => {
  if (!first) return DEFAULT_ACTIVITY_PAGE_SIZE;
  return Math.min(Math.max(first, 1), MAX_ACTIVITY_PAGE_SIZE);
};

const normalizeActivityFilter = (
  filter: WorkspaceMemberActivityFilterInput | null | undefined,
) => {
  const types = normalizeStringList(filter?.types, "activity types");
  const eventIds = normalizeStringList(filter?.eventIds, "event filters");
  const query = filter?.query?.trim() || undefined;
  if (query && query.length > MAX_ACTIVITY_QUERY_LENGTH) {
    throw new ApiError("INVALID_INPUT", "Activity search is too long");
  }
  return {
    types,
    eventIds,
    query,
  };
};

const normalizeStringList = (
  values: readonly string[] | null | undefined,
  label: string,
): string[] | undefined => {
  if (values === null || values === undefined) return undefined;
  if (values.length > MAX_ACTIVITY_FILTER_VALUES) {
    throw new ApiError("INVALID_INPUT", `Too many ${label}`);
  }
  return values.map((value) => {
    const trimmed = value.trim();
    if (!trimmed) throw new ApiError("INVALID_INPUT", `Invalid ${label}`);
    return trimmed;
  });
};
