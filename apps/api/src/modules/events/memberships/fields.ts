import type { EventMembershipResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toAuthUser } from "@/modules/auth/mapper";
import { toUser } from "@/modules/users/mapper";
import { toWorkspaceMemberParent } from "@/modules/workspaces/members/mapper";
import { toGraphQLRole } from "@/modules/workspaces/roles/mapper";
import { toGraphQLWorkspace } from "@/modules/workspaces/workspace/mapper";
import { deriveScheduleState } from "../helpers/schedule-state";
import { toEventParent } from "../mapper";

/**
 * Field resolvers for `EventMembership`. Relations hydrate from parent ids
 * through request-scoped DataLoaders.
 */
export const eventMembershipFieldResolvers: EventMembershipResolvers = {
  workspace: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.workspaceById.load(parent.workspaceId),
      "Workspace could not be resolved",
    ).then(toGraphQLWorkspace),
  event: async (parent, _args, ctx) => {
    const row = await loadRequired(
      ctx.loaders.eventById.load(parent.eventId),
      "Event could not be resolved",
    );
    const dates = await ctx.loaders.eventDatesByEventId.load(row.id);
    return toEventParent(
      row,
      deriveScheduleState({ status: row.status, dates }),
    );
  },
  workspaceMember: async (parent, _args, ctx) => {
    const row = await ctx.loaders.workspaceMembershipByIdActive.load(
      parent.workspaceMembershipId,
    );
    if (!row) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Workspace member could not be resolved",
      );
    }
    return toWorkspaceMemberParent(row);
  },
  role: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.roleById.load(parent.roleId),
      "Event membership role could not be resolved",
    ).then((row) =>
      toGraphQLRole(row, { workspaceContextId: parent.workspaceId }),
    ),
  createdBy: async (parent, _args, ctx) => {
    if (!parent.createdById) return null;
    const row = await ctx.loaders.userById.load(parent.createdById);
    return row ? toUser(toAuthUser(row)) : null;
  },
};
