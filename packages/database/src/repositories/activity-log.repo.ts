import { count, desc } from "drizzle-orm";
import type { ActivityLog } from "../schema/activity-log";
import { activityLog } from "../schema/activity-log";
import type { DbClient } from "../types";
import {
  createActivityLogMemberFeedRepository,
  type ListMemberActivityPageArgs,
} from "./activity-log.member-feed";
import {
  createActivityLogTargetFeedRepository,
  type ListTargetFeedArgs,
} from "./activity-log.target-feed";
import {
  buildWorkspaceFeedWhereCondition,
  encodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
  type WorkspaceActivityFeedFilter,
} from "./activity-log.workspace-feed";
import {
  createActivityLogWriteRepository,
  type InsertActivityInput,
} from "./activity-log.write";

export type {
  InsertActivityInput,
  ListMemberActivityPageArgs,
  ListTargetFeedArgs,
};

export type ActivityLogRepository = ReturnType<
  typeof createActivityLogRepository
>;

export type ListWorkspaceFeedArgs = {
  workspaceId: string;
  filter: WorkspaceActivityFeedFilter;
  cursor: WorkspaceActivityCursor | null;
  limit: number;
  accessibleEventIds: readonly string[];
  includeAllWorkspaceEvents: boolean;
};

export type ActivityLogConnectionPage = {
  rows: ActivityLog[];
  cursors: string[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
};

/** Repository factory for the append-only `activity_log` table. */
export const createActivityLogRepository = (db: DbClient) => ({
  ...createActivityLogWriteRepository(db),
  ...createActivityLogMemberFeedRepository(db),
  ...createActivityLogTargetFeedRepository(db),

  /** Lists a workspace activity feed page with row-level event activity visibility. */
  listWorkspaceFeed: async (
    args: ListWorkspaceFeedArgs,
  ): Promise<ActivityLogConnectionPage> => {
    const where = buildWorkspaceFeedWhereCondition({
      workspaceId: args.workspaceId,
      filter: args.filter,
      cursor: args.cursor,
      accessibleEventIds: args.accessibleEventIds,
      includeAllWorkspaceEvents: args.includeAllWorkspaceEvents,
    });
    const countWhere = buildWorkspaceFeedWhereCondition({
      workspaceId: args.workspaceId,
      filter: args.filter,
      cursor: null,
      accessibleEventIds: args.accessibleEventIds,
      includeAllWorkspaceEvents: args.includeAllWorkspaceEvents,
    });
    const rows = await db
      .select()
      .from(activityLog)
      .where(where)
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(args.limit + 1);
    const [countRow] = await db
      .select({ value: count() })
      .from(activityLog)
      .where(countWhere);
    const pageRows = rows.slice(0, args.limit);
    const cursors = pageRows.map((row) =>
      encodeWorkspaceActivityCursor({
        createdAt: row.createdAt,
        id: row.id,
      }),
    );

    return {
      rows: pageRows,
      cursors,
      totalCount: Number(countRow?.value ?? 0),
      hasNextPage: rows.length > args.limit,
      endCursor: cursors.at(-1) ?? null,
    };
  },
});
