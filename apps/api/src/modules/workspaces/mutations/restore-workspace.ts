import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertWorkspaceOwnerSystemRole,
  requireWorkspacePermission,
} from "@/modules/workspaces/members/access";
import { userDisplayLabel } from "../members/labels";
import { recordWorkspaceRestored } from "../workspace/activity";
import { toGraphQLWorkspace } from "../workspace/mapper";

/** Restores a deactivated workspace. */
export const restoreWorkspaceResolver: NonNullable<
  MutationResolvers["restoreWorkspace"]
> = async (_parent, { workspaceId }, ctx) => {
  requireAuth(ctx);
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.restore",
    { allowDeactivated: true },
  );
  assertWorkspaceOwnerSystemRole(access);
  const actorLabel = userDisplayLabel(ctx.user);

  const workspace = await ctx.db.transaction(async ({ repos }) => {
    const previous = await repos.workspaces.findByIdForUpdate(workspaceId);
    if (!previous || previous.deactivatedAt === null) {
      throw new ApiError(
        "WORKSPACE_NOT_DEACTIVATED",
        "Workspace is not deactivated",
      );
    }

    const restored = await repos.workspaces.restoreIfDeactivated({
      id: workspaceId,
      updatedAt: new Date(),
    });
    if (!restored) {
      throw new ApiError(
        "WORKSPACE_NOT_DEACTIVATED",
        "Workspace is not deactivated",
      );
    }

    // 0020 locks restore as workspace-only: billing is not reactivated here.
    await recordWorkspaceRestored(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      actorLabel,
      workspaceName: restored.name,
      previouslyDeactivatedAt: previous.deactivatedAt,
      previouslyDeactivatedBy: previous.deactivatedBy,
    });

    return restored;
  });

  return { workspace: toGraphQLWorkspace(workspace) };
};
