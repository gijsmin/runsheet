import type { MutationResolvers } from "@generated/resolvers";
import { grantEventMembershipInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventEditable, assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";
import { recordEventMembershipGranted } from "../memberships/activity";
import {
  assertCallerCanGrantEventRole,
  assertEventRoleAssignableToEvent,
} from "../memberships/grantability";
import { toEventMembershipParent } from "../memberships/mapper";

/** Grants an event-scoped role on an event to an active workspace member. Maps unique-violations to CONFLICT. */
export const grantEventMembershipResolver: NonNullable<
  MutationResolvers["grantEventMembership"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(grantEventMembershipInputSchema, input);

  const event = await ctx.repos.events.findById(parsed.eventId);
  assertEventExists(event);

  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    requiredKey: "event.members.manage",
  });
  assertEventEditable(event);

  const target = await ctx.repos.workspaceMemberships.findByIdActive(
    parsed.workspaceMembershipId,
  );
  if (!target) {
    throw new ApiError("INVALID_INPUT", "Workspace member is not active");
  }
  if (target.workspaceId !== event.workspaceId) {
    throw new ApiError(
      "INVALID_INPUT",
      "Membership and event belong to different workspaces",
    );
  }

  const role = assertEventRoleAssignableToEvent(
    await ctx.repos.roles.findById(parsed.roleId),
    event,
  );
  await assertCallerCanGrantEventRole(ctx, {
    workspaceId: event.workspaceId,
    eventId: event.id,
    role,
  });

  try {
    const created = await ctx.db.transaction(async ({ repos }) => {
      await repos.workspaceMemberships.lockWorkspaceMemberships(
        event.workspaceId,
      );
      const lockedTarget = await repos.workspaceMemberships.findByIdActive(
        parsed.workspaceMembershipId,
      );
      if (!lockedTarget) {
        throw new ApiError("INVALID_INPUT", "Workspace member is not active");
      }
      if (lockedTarget.workspaceId !== event.workspaceId) {
        throw new ApiError(
          "INVALID_INPUT",
          "Membership and event belong to different workspaces",
        );
      }

      const row = await repos.eventMemberships.create({
        workspaceId: event.workspaceId,
        eventId: event.id,
        workspaceMembershipId: lockedTarget.id,
        roleId: role.id,
        createdBy: access.membership.userId,
      });
      await recordEventMembershipGranted(repos, {
        workspaceId: event.workspaceId,
        actorUserId: access.membership.userId,
        eventId: event.id,
        eventMembershipId: row.id,
        workspaceMembershipId: lockedTarget.id,
        roleId: role.id,
      });
      return row;
    });
    return toEventMembershipParent(created);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Event membership already exists");
    }
    throw mapPostgresError(err) ?? err;
  }
};
