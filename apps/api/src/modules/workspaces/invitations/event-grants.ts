import type {
  Repositories,
  WorkspaceInvitation,
  WorkspaceInvitationEventGrant,
} from "@runsheet/database";
import type { InviteWorkspaceMemberInput } from "@runsheet/validation";
import { isUniqueViolation } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { assertEventExists } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordEventMembershipGranted } from "@/modules/events/memberships/activity";
import {
  assertCallerCanGrantEventRole,
  assertEventRoleAssignableToEvent,
} from "@/modules/events/memberships/grantability";

type InviteEventGrantInput = NonNullable<
  InviteWorkspaceMemberInput["eventGrants"]
>[number];

export const validateInvitationEventGrants = async (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    actorUserId: string;
    grants: readonly InviteEventGrantInput[] | undefined;
    grantedAt: Date;
  },
): Promise<WorkspaceInvitationEventGrant[]> => {
  const grants = args.grants ?? [];
  const seen = new Set<string>();
  const validated: WorkspaceInvitationEventGrant[] = [];

  for (const grant of grants) {
    try {
      const dedupeKey = `${grant.eventId}:${grant.roleId}`;
      if (seen.has(dedupeKey)) {
        throw new ApiError("INVALID_INPUT", "Duplicate event grant");
      }
      seen.add(dedupeKey);

      const event = await ctx.repos.events.findById(grant.eventId);
      assertEventExists(event);
      if (event.workspaceId !== args.workspaceId) {
        throw new ApiError(
          "INVALID_INPUT",
          "Event belongs to a different workspace",
        );
      }
      if (event.status === "archived") {
        throw new ApiError("INVALID_INPUT", "Event is archived");
      }

      await requireEventPermission(ctx, {
        workspaceId: event.workspaceId,
        eventId: event.id,
        requiredKey: "event.members.manage",
      });

      const role = assertEventRoleAssignableToEvent(
        await ctx.repos.roles.findById(grant.roleId),
        event,
      );
      await assertCallerCanGrantEventRole(ctx, {
        workspaceId: event.workspaceId,
        eventId: event.id,
        role,
      });

      validated.push({
        eventId: event.id,
        roleId: role.id,
        grantedBy: args.actorUserId,
        grantedAt: args.grantedAt.toISOString(),
      });
    } catch (error) {
      // Attach which grant failed so the dashboard surfaces the row error on the
      // correct draft row (not always the last). Validation logic is unchanged;
      // this only enriches the error payload with the offending (eventId, roleId).
      throw withGrantContext(error, grant);
    }
  }

  return validated;
};

/** Re-throws an ApiError with the offending grant's identity merged into details. */
const withGrantContext = (
  error: unknown,
  grant: InviteEventGrantInput,
): unknown => {
  if (!(error instanceof ApiError) || error.details?.eventId !== undefined) {
    return error;
  }
  // Expose the offending grant identity so the dashboard can place the row error
  // on the right draft row in production too (details are stripped by default).
  // eventId/roleId are client-supplied and the existing `permission` key is
  // coarse, so this discloses nothing sensitive.
  return new ApiError(error.code, error.message, {
    details: { ...error.details, eventId: grant.eventId, roleId: grant.roleId },
    ...(error.path ? { path: error.path } : {}),
    cause: error,
    exposeDetails: true,
  });
};

export const materializeInvitationEventGrants = async (
  repos: Repositories,
  args: {
    invitation: WorkspaceInvitation;
    workspaceMembershipId: string;
  },
): Promise<void> => {
  const seen = new Set<string>();

  for (const grant of args.invitation.eventGrants) {
    const dedupeKey = `${grant.eventId}:${grant.roleId}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const event = await repos.events.findById(grant.eventId);
    if (
      !event ||
      event.deletedAt !== null ||
      event.status === "archived" ||
      event.workspaceId !== args.invitation.workspaceId
    ) {
      continue;
    }

    const role = await repos.roles.findById(grant.roleId);
    if (
      !role ||
      role.deletedAt !== null ||
      role.scope !== "event" ||
      (role.workspaceId !== null && role.workspaceId !== event.workspaceId)
    ) {
      continue;
    }

    let created: Awaited<ReturnType<typeof repos.eventMemberships.create>>;
    try {
      created = await repos.eventMemberships.create({
        workspaceId: event.workspaceId,
        eventId: event.id,
        workspaceMembershipId: args.workspaceMembershipId,
        roleId: role.id,
        createdBy: grant.grantedBy,
      });
    } catch (err) {
      // A unique violation against (workspace_membership_id, event_id, role_id)
      // means the membership already exists; the accept is idempotent and we
      // intentionally skip the activity row for the pre-existing membership.
      if (isUniqueViolation(err)) continue;
      throw err;
    }
    await recordEventMembershipGranted(repos, {
      workspaceId: event.workspaceId,
      actorUserId: grant.grantedBy,
      eventId: event.id,
      eventMembershipId: created.id,
      workspaceMembershipId: args.workspaceMembershipId,
      roleId: role.id,
    });
  }
};
