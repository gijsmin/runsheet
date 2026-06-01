import type { MutationResolvers } from "@generated/resolvers";
import { assertFound } from "@/core/errors/assertions";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { recordEventMembershipRevoked } from "../memberships/activity";
import { assertEventMembershipRevokeDoesNotSelfLockout } from "../memberships/grantability";

/** Removes an event membership and records `event.membership_revoked` activity in one transaction. */
export const revokeEventMembershipResolver: NonNullable<
  MutationResolvers["revokeEventMembership"]
> = async (_parent, { eventMembershipId }, ctx) => {
  const current = await ctx.repos.eventMemberships.findById(eventMembershipId);
  assertFound(current, "Event membership not found");

  const event = await ctx.repos.events.findById(current.eventId);
  assertEventExists(event);

  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    requiredKey: "event.members.manage",
  });
  assertEventEditable(event);

  await ctx.db.transaction(async ({ repos }) => {
    await assertEventMembershipRevokeDoesNotSelfLockout(repos, {
      access,
      eventId: event.id,
      removingMembership: current,
    });
    await repos.eventMemberships.remove(current.id);
    await recordEventMembershipRevoked(repos, {
      workspaceId: event.workspaceId,
      actorUserId: access.membership.userId,
      eventId: event.id,
      eventMembershipId: current.id,
      workspaceMembershipId: current.workspaceMembershipId,
      roleId: current.roleId,
    });
  });

  return current.id;
};
