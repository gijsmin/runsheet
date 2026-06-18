import { count, desc, getTableColumns } from "drizzle-orm";
import type { ActivityLog } from "../schema/activity-log";
import { activityLog } from "../schema/activity-log";
import type { DbClient } from "../types";
import { createActivityLogMemberFeedRepository } from "./activity-log/member-feed";
import { createActivityLogTargetFeedRepository } from "./activity-log/target-feed";
import {
  activityCursorCreatedAtSql,
  buildWorkspaceFeedWhereCondition,
  encodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
  type WorkspaceActivityFeedFilter,
} from "./activity-log/workspace-feed";
import { createActivityLogWriteRepository } from "./activity-log/write";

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
  /** Computed on the first page only; `null` on subsequent (cursor) pages. */
  totalCount: number | null;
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
    const rows = await db
      .select({
        ...getTableColumns(activityLog),
        createdAtCursor: activityCursorCreatedAtSql,
      })
      .from(activityLog)
      .where(where)
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(args.limit + 1);
    const pageRows = rows.slice(0, args.limit);
    const cursors = pageRows.map((row) =>
      encodeWorkspaceActivityCursor({
        createdAt: row.createdAtCursor,
        id: row.id,
      }),
    );
    const cleanRows = pageRows.map(({ createdAtCursor, ...row }) => row);

    // `totalCount` is first-page-only: the COUNT(*) is skipped on cursor pages
    // (the UI drives "load more" off `hasNextPage`), so it returns null there.
    let totalCount: number | null = null;
    if (args.cursor === null) {
      const countWhere = buildWorkspaceFeedWhereCondition({
        workspaceId: args.workspaceId,
        filter: args.filter,
        cursor: null,
        accessibleEventIds: args.accessibleEventIds,
        includeAllWorkspaceEvents: args.includeAllWorkspaceEvents,
      });
      const [countRow] = await db
        .select({ value: count() })
        .from(activityLog)
        .where(countWhere);
      totalCount = Number(countRow?.value ?? 0);
    }

    return {
      rows: cleanRows,
      cursors,
      totalCount,
      hasNextPage: rows.length > args.limit,
      endCursor: cursors.at(-1) ?? null,
    };
  },
});
