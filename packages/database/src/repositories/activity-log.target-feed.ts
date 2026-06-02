import { and, count, desc, eq, isNull, lt, or } from "drizzle-orm";
import { activityLog } from "../schema/activity-log";
import type { DbClient } from "../types";
import type { ActivityLogConnectionPage } from "./activity-log.repo";
import {
  encodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
} from "./activity-log.workspace-feed";

export type ListTargetFeedArgs = {
  workspaceId: string;
  // Event-scoped targets (e.g. attendees) pass their event id; workspace-scoped
  // targets (e.g. partners) set workspaceScopedOnly to enforce event_id IS NULL.
  eventId?: string;
  workspaceScopedOnly?: boolean;
  targetType: string;
  targetId: string;
  limit: number;
  cursor: WorkspaceActivityCursor | null;
};

export const createActivityLogTargetFeedRepository = (db: DbClient) => ({
  /**
   * Lists the newest-first activity page for a single target (e.g. one attendee
   * or partner), scoped to its workspace and target.
   */
  listTargetFeed: async (
    args: ListTargetFeedArgs,
  ): Promise<ActivityLogConnectionPage> => {
    const scope = and(
      eq(activityLog.workspaceId, args.workspaceId),
      ...(args.eventId ? [eq(activityLog.eventId, args.eventId)] : []),
      ...(!args.eventId && args.workspaceScopedOnly
        ? [isNull(activityLog.eventId)]
        : []),
      eq(activityLog.targetType, args.targetType),
      eq(activityLog.targetId, args.targetId),
    );
    const where = args.cursor
      ? and(
          scope,
          or(
            lt(activityLog.createdAt, args.cursor.createdAt),
            and(
              eq(activityLog.createdAt, args.cursor.createdAt),
              lt(activityLog.id, args.cursor.id),
            ),
          ),
        )
      : scope;

    const rows = await db
      .select()
      .from(activityLog)
      .where(where)
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(args.limit + 1);
    const [countRow] = await db
      .select({ value: count() })
      .from(activityLog)
      .where(scope);

    const pageRows = rows.slice(0, args.limit);
    const cursors = pageRows.map((row) =>
      encodeWorkspaceActivityCursor({ createdAt: row.createdAt, id: row.id }),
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
