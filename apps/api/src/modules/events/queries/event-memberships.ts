import type { QueryResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { toEventMembershipParent } from "../memberships/mapper";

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

  const eventId = filter?.eventId ?? undefined;
  const memberId = filter?.memberId ?? undefined;
  if (!eventId && !memberId) {
    throw new ApiError("INVALID_INPUT", "Provide eventId or memberId");
  }

  if (eventId) {
    const event = await ctx.loaders.eventById.load(eventId);
    assertEventExists(event);
    if (event.workspaceId !== workspaceId) {
      throw new ApiError("NOT_FOUND", "Event not found");
    }
    await requireEventPermission(ctx, {
      workspaceId,
      eventId,
      requiredKey: "event.members.manage",
    });
    if (memberId) {
      await assertMemberInWorkspace(ctx, { workspaceId, memberId });
    }
  } else if (memberId) {
    await requireWorkspacePermission(
      ctx,
      workspaceId,
      "workspace.members.view",
    );
    await assertMemberInWorkspace(ctx, { workspaceId, memberId });
  }

  const rows = await ctx.repos.eventMemberships.listByFilter({
    workspaceId,
    ...(eventId ? { eventId } : {}),
    ...(memberId ? { workspaceMembershipId: memberId } : {}),
  });

  return rows.map(toEventMembershipParent);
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
