import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import {
  type ActivityConnectionResult,
  parseActivityConnectionCursor,
  parseActivityConnectionFirst,
  toActivityConnection,
} from "@/modules/activity/helpers/connection";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { requirePartnerAccess } from "../helpers/access";

/**
 * Lists the activity feed for a single partner. Requires BOTH `partner.view`
 * and `partner.activity.view` (workspace-scoped). Partner activity is
 * workspace-scoped (no event), so the target feed is read by workspace + target
 * via `activity_log_target_created_idx`. Reuses the shared `ActivityConnection`
 * keyset cursor; records nothing.
 */
export const partnerActivityResolver: NonNullable<
  QueryResolvers["partnerActivity"]
> = async (_parent, args, ctx): Promise<ActivityConnectionResult> => {
  requireAuth(ctx);

  const { partner, workspaceId } = await requirePartnerAccess(
    ctx,
    args.partnerId,
    "partner.view",
  );
  await requireWorkspacePermission(ctx, workspaceId, "partner.activity.view");

  const first = parseActivityConnectionFirst(args.first);
  const cursor = parseActivityConnectionCursor(args.after);

  const page = await ctx.repos.activityLog.listTargetFeed({
    workspaceId,
    workspaceScopedOnly: true,
    targetType: "partner",
    targetId: partner.id,
    limit: first,
    cursor,
  });

  return toActivityConnection(page);
};
