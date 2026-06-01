import type { QueryResolvers } from "@generated/resolvers";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toPartnersRepoFilter } from "../helpers/filters";
import { toPartnerParent } from "../mapper";

/**
 * Lists a workspace's partners. Requires workspace-scoped `partner.view`; the
 * default hides archived and soft-deleted rows and honors
 * `status`/`includeArchived`/`type`/`search` (name + email_domain). Workspace
 * isolation is enforced by the repo filtering on `workspace_id`.
 */
export const partnersResolver: NonNullable<QueryResolvers["partners"]> = async (
  _parent,
  { workspaceId, filter },
  ctx,
) => {
  await requireWorkspacePermission(ctx, workspaceId, "partner.view");
  const rows = await ctx.repos.partners.listByWorkspace({
    workspaceId,
    filter: toPartnersRepoFilter(filter),
  });
  return rows.map(toPartnerParent);
};
