import type {
  QueryResolvers,
  WorkspaceActivityFilterInput,
} from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { resolveWorkspaceActivityEventScope } from "@/modules/activity/helpers/workspace-feed-access";
import {
  decodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
} from "@/modules/activity/helpers/workspace-feed-cursor";
import type { WorkspaceActivityFeedFilter } from "@/modules/activity/helpers/workspace-feed-query";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toActivityLogEntryParent } from "../mapper";

const DEFAULT_FIRST = 25;
const MAX_FIRST = 100;
const MAX_ACTOR_FILTER_VALUES = 50;

type WorkspaceActivityConnection = {
  edges: Array<{
    cursor: string;
    node: ReturnType<typeof toActivityLogEntryParent>;
  }>;
  pageInfo: {
    hasNextPage: boolean;
    endCursor: string | null;
  };
  totalCount: number;
};

/** Lists workspace and authorized event-scoped activity rows for a workspace. */
export const workspaceActivityResolver: NonNullable<
  QueryResolvers["workspaceActivity"]
> = async (_parent, args, ctx): Promise<WorkspaceActivityConnection> => {
  const first = parseFirst(args.first);
  const cursor = parseCursor(args.after);
  const { filter, includeEventScoped } = parseFilter(args.filter);
  const access = await requireWorkspacePermission(
    ctx,
    args.workspaceId,
    "activity.view",
  );
  const eventScope = includeEventScoped
    ? await resolveWorkspaceActivityEventScope(ctx.repos, {
        workspaceId: args.workspaceId,
        access,
      })
    : { includeAllWorkspaceEvents: false, accessibleEventIds: [] };

  const page = await ctx.repos.activityLog.listWorkspaceFeed({
    workspaceId: args.workspaceId,
    filter,
    cursor,
    limit: first,
    accessibleEventIds: eventScope.accessibleEventIds,
    includeAllWorkspaceEvents: eventScope.includeAllWorkspaceEvents,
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

const parseFilter = (
  filter: WorkspaceActivityFilterInput | null | undefined,
): {
  filter: WorkspaceActivityFeedFilter;
  includeEventScoped: boolean;
} => {
  const actorUserIds = filter?.actorUserIds ?? undefined;
  if (actorUserIds && actorUserIds.length > MAX_ACTOR_FILTER_VALUES) {
    throw new ApiError("INVALID_INPUT", "Too many actor filters");
  }

  const types = filter?.types
    ? filter.types.map((type) => {
        const trimmed = type.trim();
        if (trimmed.length === 0) {
          throw new ApiError("INVALID_INPUT", "Activity type is required");
        }
        return trimmed;
      })
    : undefined;
  const since = parseOptionalDate(filter?.since);
  const until = parseOptionalDate(filter?.until);
  if (since && until && since.getTime() >= until.getTime()) {
    throw new ApiError("INVALID_INPUT", "Invalid date range");
  }

  return {
    filter: {
      actorUserIds: actorUserIds ? [...actorUserIds] : undefined,
      types,
      since,
      until,
    },
    includeEventScoped: filter?.includeEventScoped === true,
  };
};

const parseOptionalDate = (
  value: Date | string | null | undefined,
): Date | undefined => {
  if (value === null || value === undefined) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError("INVALID_INPUT", "Invalid DateTime");
  }
  return date;
};
