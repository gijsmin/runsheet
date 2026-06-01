import type {
  WorkspaceInvitationEventGrantResolvers,
  WorkspaceInvitationResolvers,
} from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toAuthUser } from "@/modules/auth/mapper";
import { toEventParent } from "@/modules/events/mapper";
import { toUser } from "@/modules/users/mapper";
import { workspaceRoleGrantsAllEvents } from "../members/constants";
import { toGraphQLRole } from "../roles/mapper";
import { toGraphQLWorkspace } from "../workspace/mapper";
import { toWorkspaceInvitationEventGrantParent } from "./mapper";

/**
 * Field resolvers for `WorkspaceInvitation`. The parent is
 * `WorkspaceInvitationParent` (declared via codegen `mappers` config);
 * these resolvers hydrate relations via DataLoaders.
 */
export const workspaceInvitationFieldResolvers: WorkspaceInvitationResolvers = {
  workspace: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.workspaceById.load(parent.workspaceId),
      "Workspace could not be resolved",
    ).then(toGraphQLWorkspace),
  role: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.roleById.load(parent.roleId),
      "Invitation role could not be resolved",
    ).then((row) =>
      toGraphQLRole(row, { workspaceContextId: parent.workspaceId }),
    ),
  invitedBy: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.userById.load(parent.invitedByUserId),
      "Inviter user could not be resolved",
    ).then((row) => toUser(toAuthUser(row))),
  acceptedBy: async (parent, _args, ctx) => {
    if (!parent.acceptedByUserId) return null;
    const row = await ctx.loaders.userById.load(parent.acceptedByUserId);
    return row ? toUser(toAuthUser(row)) : null;
  },
  eventAccessSummary: async (parent, _args, ctx) => {
    const role = await loadRequired(
      ctx.loaders.roleById.load(parent.roleId),
      "Invitation role could not be resolved",
    );
    return {
      allEvents: workspaceRoleGrantsAllEvents(role.permissions),
      specificEventCount: parent.eventGrants.length,
    };
  },
  eventGrants: async (parent, _args, ctx) => {
    if (parent.eventGrants.length === 0) return [];
    // Defensive filter against hard-deleted records (not part of product flows
    // for events/roles, but system-owned data is theoretically reachable):
    // batch-load through the existing DataLoaders so the per-field resolvers
    // can re-use the cached entries without a second roundtrip, then omit
    // any grant whose underlying event or role returns null.
    const eventIds = Array.from(
      new Set(parent.eventGrants.map((grant) => grant.eventId)),
    );
    const roleIds = Array.from(
      new Set(parent.eventGrants.map((grant) => grant.roleId)),
    );
    const [events, roles] = await Promise.all([
      Promise.all(eventIds.map((id) => ctx.loaders.eventById.load(id))),
      Promise.all(roleIds.map((id) => ctx.loaders.roleById.load(id))),
    ]);
    const knownEventIds = new Set(
      events
        .filter((row): row is NonNullable<typeof row> => row !== null)
        .map((row) => row.id),
    );
    const knownRoleIds = new Set(
      roles
        .filter((row): row is NonNullable<typeof row> => row !== null)
        .map((row) => row.id),
    );
    return parent.eventGrants
      .filter(
        (grant) =>
          knownEventIds.has(grant.eventId) && knownRoleIds.has(grant.roleId),
      )
      .map(toWorkspaceInvitationEventGrantParent);
  },
};

export const workspaceInvitationEventGrantFieldResolvers: WorkspaceInvitationEventGrantResolvers =
  {
    event: (parent, _args, ctx) =>
      loadRequired(
        ctx.loaders.eventById.load(parent.eventId),
        "Invitation event grant event could not be resolved",
      ).then((row) => toEventParent(row)),
    role: async (parent, _args, ctx) => {
      const event = await loadRequired(
        ctx.loaders.eventById.load(parent.eventId),
        "Invitation event grant event could not be resolved",
      );
      const role = await loadRequired(
        ctx.loaders.roleById.load(parent.roleId),
        "Invitation event grant role could not be resolved",
      );
      return toGraphQLRole(role, { workspaceContextId: event.workspaceId });
    },
    grantedBy: (parent, _args, ctx) =>
      loadRequired(
        ctx.loaders.userById.load(parent.grantedByUserId),
        "Invitation event grant user could not be resolved",
      ).then((row) => toUser(toAuthUser(row))),
  };
