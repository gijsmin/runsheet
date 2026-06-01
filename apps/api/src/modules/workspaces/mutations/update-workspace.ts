import type { MutationResolvers } from "@generated/resolvers";
import type { Workspace } from "@runsheet/database";
import { updateWorkspaceInputSchema } from "@runsheet/validation";
import { diffFields } from "@/core/activity/changes";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertFound } from "../helpers/assertions";
import { isReservedWorkspaceSlug } from "../helpers/reserved-slugs";
import { recordWorkspaceUpdated } from "../workspace/activity";
import { toGraphQLWorkspace } from "../workspace/mapper";
import { buildWorkspacePatch } from "../workspace/patches";
import { assertValidWorkspaceTimezone } from "../workspace/timezone";

/** Updates a workspace's mutable fields and records a `workspace.updated` activity row when any field changed. */
export const updateWorkspaceResolver: NonNullable<
  MutationResolvers["updateWorkspace"]
> = async (_parent, { workspaceId, input }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.update",
  );
  const parsed = parseInput(updateWorkspaceInputSchema, input);
  if (parsed.defaultTimezone !== undefined && parsed.defaultTimezone !== null) {
    assertValidWorkspaceTimezone(parsed.defaultTimezone);
  }

  const current = await ctx.repos.workspaces.findById(workspaceId);
  assertFound(current, "Workspace not found");

  const patch = buildWorkspacePatch(parsed);

  if (patch.slug && patch.slug !== current.slug) {
    if (isReservedWorkspaceSlug(patch.slug)) {
      throwApiError("SLUG_RESERVED", "Workspace slug is reserved", {
        path: ["slug"],
      });
    }
    const conflict = await ctx.repos.workspaces.findBySlug(patch.slug);
    if (conflict) {
      throwApiError("SLUG_TAKEN", "Workspace slug is already in use", {
        path: ["slug"],
      });
    }
  }

  const changes = diffFields(current, patch);
  if (Object.keys(changes).length === 0) {
    return toGraphQLWorkspace(current);
  }

  let next: Workspace;
  try {
    next = await ctx.db.transaction(async ({ repos }) => {
      const updated = await repos.workspaces.update(workspaceId, patch);
      await recordWorkspaceUpdated(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        workspaceName: updated.name,
        changes,
      });
      return updated;
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throwApiError("SLUG_TAKEN", "Workspace slug is already in use", {
        path: ["slug"],
      });
    }
    throw mapPostgresError(err) ?? err;
  }

  return toGraphQLWorkspace(next);
};
