import type { MutationResolvers } from "@generated/resolvers";
import { updateWorkspaceMemberInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertFound } from "../helpers/assertions";
import { toWorkspaceMemberParent } from "../members/mapper";

/**
 * Updates a workspace member's free-text `title` (job title / team). Gated by
 * `workspace.members.update`; an empty/whitespace title clears the field. No
 * activity row is recorded — there is no member-updated activity type yet
 * (documented gap), and the title is non-sensitive display metadata.
 */
export const updateWorkspaceMemberResolver: NonNullable<
  MutationResolvers["updateWorkspaceMember"]
> = async (_parent, { memberId, input }, ctx) => {
  const target = await ctx.repos.workspaceMemberships.findByIdActive(memberId);
  assertFound(target, "Workspace member not found");

  await requireWorkspacePermission(
    ctx,
    target.workspaceId,
    "workspace.members.update",
  );

  const parsed = parseInput(updateWorkspaceMemberInputSchema, input);
  // `title` is required by the input schema's refine; "" clears the column.
  const nextTitle =
    parsed.title && parsed.title.length > 0 ? parsed.title : null;

  const updated = await ctx.repos.workspaceMemberships.updateTitle({
    id: target.id,
    title: nextTitle,
  });

  return toWorkspaceMemberParent(updated);
};
