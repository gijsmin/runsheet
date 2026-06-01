import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { loadPartner } from "../helpers/access";
import { toPartnerParent } from "../mapper";

/**
 * Resolves a single partner by id. Returns null when missing or soft-deleted;
 * archived partners remain resolvable for historical references. The workspace
 * is derived from the loaded partner, then `partner.view` is required
 * (cross-workspace callers are rejected with NOT_FOUND).
 */
export const partnerResolver: NonNullable<QueryResolvers["partner"]> = async (
  _parent,
  { id },
  ctx,
) => {
  requireAuth(ctx);
  const loaded = await loadPartner(ctx, id);
  if (!loaded) return null;
  await requireWorkspacePermission(ctx, loaded.workspaceId, "partner.view");
  return toPartnerParent(loaded.partner);
};
