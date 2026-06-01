import type { QueryResolvers } from "@generated/resolvers";
import {
  decodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { toActivityLogEntryParent } from "@/modules/activity/mapper";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { requirePartnerAccess } from "../helpers/access";

const DEFAULT_FIRST = 25;
const MAX_FIRST = 100;

type ActivityConnectionResult = {
  edges: Array<{
    cursor: string;
    node: ReturnType<typeof toActivityLogEntryParent>;
  }>;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number;
};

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

  const first = parseFirst(args.first);
  const cursor = parseCursor(args.after);

  const page = await ctx.repos.activityLog.listTargetFeed({
    workspaceId,
    workspaceScopedOnly: true,
    targetType: "partner",
    targetId: partner.id,
    limit: first,
    cursor,
  });

  return {
    edges: page.rows.map((row, index) => ({
      cursor: page.cursors[index] ?? "",
      node: toActivityLogEntryParent(row),
    })),
    pageInfo: {
      hasNextPage: page.hasNextPage,
      endCursor: page.endCursor,
    },
    totalCount: page.totalCount,
  };
};

const parseFirst = (first: number | null | undefined): number => {
  const value = first ?? DEFAULT_FIRST;
  if (!Number.isInteger(value) || value < 1 || value > MAX_FIRST) {
    throw new ApiError("INVALID_INPUT", "Invalid page size");
  }
  return value;
};

const parseCursor = (
  after: string | null | undefined,
): WorkspaceActivityCursor | null => {
  if (!after) return null;
  const cursor = decodeWorkspaceActivityCursor(after);
  if (!cursor) throw new ApiError("INVALID_INPUT", "Invalid cursor");
  return cursor;
};
