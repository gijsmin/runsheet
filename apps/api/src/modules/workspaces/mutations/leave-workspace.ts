import type { MutationResolvers } from "@generated/resolvers";
import { idSchema, z } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { resolveMembershipAccess } from "@/modules/workspaces/members/access";
import { recordWorkspaceMemberLeft } from "../members/activity";
import { userDisplayLabel } from "../members/labels";
import { assertNotRemovingLastOwner } from "../members/last-owner";

const leaveWorkspaceArgsSchema = z.object({
  workspaceId: idSchema,
});

/** Removes the caller's own workspace membership and records `workspace.member_left`. */
export const leaveWorkspaceResolver: NonNullable<
  MutationResolvers["leaveWorkspace"]
> = async (_parent, args, ctx) => {
  requireAuth(ctx);
  const { workspaceId } = parseInput(leaveWorkspaceArgsSchema, args);
  const authedUser = ctx.user;

  const access = await resolveMembershipAccess(
    ctx.repos,
    authedUser.id,
    workspaceId,
  );
  if (!access) {
    throw new ApiError("FORBIDDEN", "Not a member of this workspace");
  }

  await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(workspaceId);

    const lockedAccess = await resolveMembershipAccess(
      repos,
      authedUser.id,
      workspaceId,
    );
    if (!lockedAccess) {
      throw new ApiError("FORBIDDEN", "Not a member of this workspace");
    }

    await assertNotRemovingLastOwner({
      repos,
      workspaceId,
      targetMembershipId: lockedAccess.membership.id,
      action: "remove",
    });

    await repos.workspaceMemberships.markRemoved({
      id: lockedAccess.membership.id,
      removedAt: new Date(),
    });
    const cascadedEventMembershipsCount =
      await repos.eventMemberships.removeAllForMembership(
        lockedAccess.membership.id,
      );

    const actor = await repos.users.findById(lockedAccess.membership.userId);
    const actorLabel = userDisplayLabel(actor ?? authedUser);
    await recordWorkspaceMemberLeft(repos, {
      workspaceId,
      actorUserId: lockedAccess.membership.userId,
      memberId: lockedAccess.membership.id,
      cascadedEventMembershipsCount,
      summary: `${actorLabel} left the workspace`,
    });
    await recomputeOverLimit(repos, workspaceId);
  });

  return { success: true };
};
