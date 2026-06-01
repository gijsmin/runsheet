import type { QueryResolvers } from "@generated/resolvers";
import {
  decodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import { requireAuth } from "@/core/graphql/guards";
import { toActivityLogEntryParent } from "@/modules/activity/mapper";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadAttendee } from "../helpers/access";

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
 * Lists the activity feed for a single attendee. Requires attendee visibility
 * plus BOTH `event.activity.view` and `attendee.activity.view` (event-scoped).
 * Soft-deleted attendees still surface their audit trail to authorized viewers.
 * Reuses the `ActivityConnection` keyset cursor; records nothing.
 */
export const attendeeActivityResolver: NonNullable<
  QueryResolvers["attendeeActivity"]
> = async (_parent, args, ctx): Promise<ActivityConnectionResult> => {
  requireAuth(ctx);

  const loaded = await loadAttendee(ctx, args.attendeeId, {
    includeDeleted: true,
  });
  assertFound(loaded, "Attendee not found");

  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "attendee.view",
  });
  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "event.activity.view",
  });
  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "attendee.activity.view",
  });

  const first = parseFirst(args.first);
  const cursor = parseCursor(args.after);

  const page = await ctx.repos.activityLog.listTargetFeed({
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    targetType: "attendee",
    targetId: loaded.attendee.id,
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
