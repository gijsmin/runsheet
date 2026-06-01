import type {
  QueryEventMembershipsArgs,
  QueryResolvers,
} from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import {
  type EventMembershipParent,
  toEventMembershipParent,
} from "../memberships/mapper";

type EventMembershipFilter =
  | { eventId: string; memberId?: string }
  | { eventId?: string; memberId: string };

/**
 * Lists event memberships within a workspace, filtered by event id or
 * workspace-membership id. Requires `event.members.manage` on the target event
 * when filtering by `eventId`, or workspace `workspace.members.view` when
 * filtering only by `memberId`.
 */
export const eventMembershipsResolver: NonNullable<
  QueryResolvers["eventMemberships"]
> = async (_parent, { workspaceId, filter }, ctx) => {
  requireAuth(ctx);

  const normalizedFilter = assertMembershipFilter(filter);

  await authorizeEventMembershipList(ctx, {
    workspaceId,
    filter: normalizedFilter,
  });

  const rows = await ctx.repos.eventMemberships.listByFilter(
    toListByFilterArgs(workspaceId, normalizedFilter),
  );

  return rows.map<EventMembershipParent>(toEventMembershipParent);
};

const assertMembershipFilter = (
  filter: QueryEventMembershipsArgs["filter"],
): EventMembershipFilter => {
  const eventId = filter?.eventId ?? undefined;
  const memberId = filter?.memberId ?? undefined;
  if (!eventId && !memberId) {
    throw new ApiError("INVALID_INPUT", "Provide eventId or memberId");
  }
  if (eventId) {
    return memberId ? { eventId, memberId } : { eventId };
  }
  return { memberId: memberId as string };
};

const authorizeEventMembershipList = async (
  ctx: GraphQLContext,
  args: { workspaceId: string; filter: EventMembershipFilter },
): Promise<void> => {
  if (args.filter.eventId) {
    await authorizeByEvent(ctx, {
      workspaceId: args.workspaceId,
      eventId: args.filter.eventId,
    });
    if (args.filter.memberId) {
      await assertMemberInWorkspace(ctx, {
        workspaceId: args.workspaceId,
        memberId: args.filter.memberId,
      });
    }
    return;
  }
  await authorizeByMember(ctx, {
    workspaceId: args.workspaceId,
    memberId: args.filter.memberId as string,
  });
};

const authorizeByEvent = async (
  ctx: GraphQLContext,
  args: { workspaceId: string; eventId: string },
): Promise<void> => {
  const event = await ctx.loaders.eventById.load(args.eventId);
  assertEventExists(event);
  if (event.workspaceId !== args.workspaceId) {
    throw new ApiError("NOT_FOUND", "Event not found");
  }
  await requireEventPermission(ctx, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    requiredKey: "event.members.manage",
  });
};

const authorizeByMember = async (
  ctx: GraphQLContext,
  args: { workspaceId: string; memberId: string },
): Promise<void> => {
  await requireWorkspacePermission(
    ctx,
    args.workspaceId,
    "workspace.members.view",
  );
  await assertMemberInWorkspace(ctx, args);
};

const assertMemberInWorkspace = async (
  ctx: GraphQLContext,
  args: { workspaceId: string; memberId: string },
): Promise<void> => {
  const member = await ctx.repos.workspaceMemberships.findByIdActive(
    args.memberId,
  );
  if (!member || member.workspaceId !== args.workspaceId) {
    throw new ApiError("NOT_FOUND", "Workspace member not found");
  }
};

const toListByFilterArgs = (
  workspaceId: string,
  filter: EventMembershipFilter,
): {
  workspaceId: string;
  eventId?: string;
  workspaceMembershipId?: string;
} => {
  const args: {
    workspaceId: string;
    eventId?: string;
    workspaceMembershipId?: string;
  } = { workspaceId };
  if (filter.eventId) args.eventId = filter.eventId;
  if (filter.memberId) args.workspaceMembershipId = filter.memberId;
  return args;
};
