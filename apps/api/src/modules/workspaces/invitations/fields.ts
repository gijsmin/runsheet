import type {
  WorkspaceInvitationEventGrantResolvers,
  WorkspaceInvitationResolvers,
} from "@generated/resolvers";
import type { GraphQLContext } from "@/core/graphql/context";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toAuthUser } from "@/modules/auth/mapper";
import { toEventParent } from "@/modules/events/mapper";
import { toUser } from "@/modules/users/mapper";
import { workspaceRoleGrantsAllEvents } from "../members/constants";
import { toGraphQLRole } from "../roles/mapper";
import { toGraphQLWorkspace } from "../workspace/mapper";
import { toWorkspaceInvitationEventGrantParent } from "./mapper";

type GrantRef = { eventId: string; roleId: string };

/** Batch-loads grant events and roles through the per-request DataLoaders. */
const loadGrantEventsAndRoles = async (
  grants: readonly GrantRef[],
  ctx: GraphQLContext,
) => {
  const eventIds = Array.from(new Set(grants.map((grant) => grant.eventId)));
  const roleIds = Array.from(new Set(grants.map((grant) => grant.roleId)));
  const [events, roles] = await Promise.all([
    Promise.all(eventIds.map((id) => ctx.loaders.eventById.load(id))),
    Promise.all(roleIds.map((id) => ctx.loaders.roleById.load(id))),
  ]);
  return {
    eventsById: new Map(
      events.flatMap((row) => (row ? [[row.id, row] as const] : [])),
    ),
    rolesById: new Map(
      roles.flatMap((row) => (row ? [[row.id, row] as const] : [])),
    ),
  };
};

/**
 * Counts the grants that would actually materialize on accept, applying the
 * staleness subset of the `materializeInvitationEventGrants` skip rules
 * (missing/soft-deleted/archived event, missing/soft-deleted role) so the
 * members-list badge reflects effective access, not the raw stored count.
 */
const countNonStaleEventGrants = async (
  parent: { eventGrants: readonly GrantRef[] },
  ctx: GraphQLContext,
): Promise<number> => {
  const grants = parent.eventGrants;
  if (grants.length === 0) return 0;
  const { eventsById, rolesById } = await loadGrantEventsAndRoles(grants, ctx);

  return grants.filter((grant) => {
    const event = eventsById.get(grant.eventId);
    const role = rolesById.get(grant.roleId);
    if (!event || !role) return false;
    if (event.deletedAt !== null) return false;
    if (event.status === "archived") return false;
    if (role.deletedAt !== null) return false;
    return true;
  }).length;
};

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
      specificEventCount: await countNonStaleEventGrants(parent, ctx),
    };
  },
  eventGrants: async (parent, _args, ctx) => {
    if (parent.eventGrants.length === 0) return [];
    // Omit grants whose event or role was hard-deleted (not a product flow,
    // but system-owned data is theoretically reachable); the loads also warm
    // the DataLoader cache for the per-grant field resolvers.
    const { eventsById, rolesById } = await loadGrantEventsAndRoles(
      parent.eventGrants,
      ctx,
    );
    return parent.eventGrants
      .filter(
        (grant) => eventsById.has(grant.eventId) && rolesById.has(grant.roleId),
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
