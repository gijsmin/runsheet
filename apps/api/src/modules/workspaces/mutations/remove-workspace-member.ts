import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import {
  assertWorkspaceAccessPermission,
  requireWorkspacePermission,
  resolveMembershipAccess,
} from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import { recordWorkspaceMemberRemoved } from "../members/activity";
import { assertNotRemovingLastOwner } from "../members/last-owner";
import { toWorkspaceMemberParent } from "../members/mapper";
import { assertCallerCanManageOwnerTarget } from "../members/owner-target";

/** Marks a workspace member removed, cascades their event memberships, and records `workspace.member_removed` in one transaction. */
export const removeWorkspaceMemberResolver: NonNullable<
  MutationResolvers["removeWorkspaceMember"]
> = async (_parent, { memberId }, ctx) => {
  requireAuth(ctx);
  const target = await ctx.repos.workspaceMemberships.findByIdActive(memberId);
  assertFound(target, "Workspace member not found");

  const access = await requireWorkspacePermission(
    ctx,
    target.workspaceId,
    "workspace.members.remove",
  );

  if (target.userId === access.membership.userId) {
    throw new ApiError("FORBIDDEN", "Cannot remove self");
  }

  const owner = await ctx.repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  assertInvariant(owner, "System Owner role missing");

  const removed = await ctx.db.transaction(async ({ repos }) => {
    await repos.workspaceMemberships.lockWorkspaceMemberships(
      target.workspaceId,
    );
    const lockedTarget =
      await repos.workspaceMemberships.findByIdActive(memberId);
    assertFound(lockedTarget, "Workspace member not found");
    const lockedAccess = await resolveMembershipAccess(
      repos,
      ctx.user.id,
      lockedTarget.workspaceId,
    );
    assertWorkspaceAccessPermission(lockedAccess, "workspace.members.remove");

    if (lockedTarget.userId === lockedAccess.membership.userId) {
      throw new ApiError("FORBIDDEN", "Cannot remove self");
    }

    assertCallerCanManageOwnerTarget({
      callerRoleId: lockedAccess.membership.roleId,
      targetCurrentRoleId: lockedTarget.roleId,
      ownerRoleId: owner.id,
    });

    if (lockedTarget.roleId === owner.id) {
      await assertNotRemovingLastOwner({
        repos,
        workspaceId: lockedTarget.workspaceId,
        targetMembershipId: lockedTarget.id,
        action: "remove",
      });
    }
    const marked = await repos.workspaceMemberships.markRemoved({
      id: lockedTarget.id,
      removedAt: new Date(),
    });
    await repos.eventMemberships.removeAllForMembership(lockedTarget.id);
    await recordWorkspaceMemberRemoved(repos, {
      workspaceId: lockedTarget.workspaceId,
      actorUserId: lockedAccess.membership.userId,
      memberId: lockedTarget.id,
    });
    await recomputeOverLimit(repos, lockedTarget.workspaceId);
    return marked;
  });

  return toWorkspaceMemberParent(removed);
};
