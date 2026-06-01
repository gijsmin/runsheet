import {
  and,
  count,
  desc,
  eq,
  isNull,
  lt,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import { decodeNumericCursor, encodeNumericCursor } from "../cursor";
import { throwRepoInvariant } from "../errors";
import {
  type ActivityLog,
  activityLog,
  type NewActivityLog,
} from "../schema/activity-log";
import type { DbClient } from "../types";
import {
  buildWorkspaceFeedWhereCondition,
  encodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
  type WorkspaceActivityFeedFilter,
} from "./activity-log.workspace-feed";

export type InsertActivityInput = Pick<
  NewActivityLog,
  "workspaceId" | "actorType" | "type" | "summary" | "targetType" | "targetId"
> &
  Partial<
    Pick<NewActivityLog, "eventId" | "actorUserId" | "actorLabel" | "metadata">
  >;

export type ActivityLogRepository = ReturnType<
  typeof createActivityLogRepository
>;

export type ListMemberActivityPageArgs = {
  workspaceId: string;
  memberId: string;
  memberUserId: string;
  memberEmail: string;
  viewerId: string;
  first: number;
  after?: string | null;
  filter?: ListMemberActivityFilter | undefined;
};

type ListMemberActivityFilter = {
  types?: readonly string[] | undefined;
  eventIds?: readonly string[] | undefined;
  query?: string | undefined;
};

export type ListWorkspaceFeedArgs = {
  workspaceId: string;
  filter: WorkspaceActivityFeedFilter;
  cursor: WorkspaceActivityCursor | null;
  limit: number;
  accessibleEventIds: readonly string[];
  includeAllWorkspaceEvents: boolean;
};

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

export type ActivityLogConnectionPage = {
  rows: ActivityLog[];
  cursors: string[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
};

const ACTIVITY_CURSOR_FIELD = "CREATED" as const;
const ACTIVITY_CURSOR_FIELDS = [ACTIVITY_CURSOR_FIELD] as const;
const WORKSPACE_ACTIVITY_PERMISSION = "activity.view";
const EVENT_ACTIVITY_PERMISSION = "event.activity.view";

/** Repository factory for the append-only `activity_log` table. */
export const createActivityLogRepository = (db: DbClient) => ({
  /** Appends a single activity log row; metadata defaults to `{}`. Caller is responsible for redaction. */
  insert: (input: InsertActivityInput): Promise<ActivityLog> =>
    db
      .insert(activityLog)
      .values({
        workspaceId: input.workspaceId,
        eventId: input.eventId ?? null,
        actorType: input.actorType,
        actorUserId: input.actorUserId ?? null,
        actorLabel: input.actorLabel ?? null,
        type: input.type,
        summary: input.summary,
        targetType: input.targetType,
        targetId: input.targetId,
        metadata: input.metadata ?? {},
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "activityLog",
            "insert",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /**
   * Counts activity rows for a single target within its workspace/event,
   * EXCLUDING the given activity types. Backs the attendee soft-delete history
   * guard: passing `excludeTypes: ["attendee.created"]` yields the count of
   * "meaningful history" rows (anything beyond creation). Scoped by
   * workspace + event + target so it never leaks across tenants.
   */
  countByTargetExcludingTypes: (args: {
    workspaceId: string;
    eventId: string;
    targetType: string;
    targetId: string;
    excludeTypes: readonly string[];
  }): Promise<number> => {
    const filters = [
      eq(activityLog.workspaceId, args.workspaceId),
      eq(activityLog.eventId, args.eventId),
      eq(activityLog.targetType, args.targetType),
      eq(activityLog.targetId, args.targetId),
    ];
    if (args.excludeTypes.length > 0) {
      filters.push(notInArray(activityLog.type, [...args.excludeTypes]));
    }
    return db
      .select({ value: count() })
      .from(activityLog)
      .where(and(...filters))
      .then(([row]) => Number(row?.value ?? 0));
  },

  /** Lists the permission-filtered, newest-first activity page for a workspace member. */
  listForMemberActivityPage: async (
    args: ListMemberActivityPageArgs,
  ): Promise<ActivityLogConnectionPage> => {
    const decoded = args.after
      ? decodeNumericCursor(
          args.after,
          ACTIVITY_CURSOR_FIELDS,
          ACTIVITY_CURSOR_FIELD,
        )
      : null;

    const page = await loadMemberActivityPage(db, {
      ...args,
      decodedCursorId: decoded?.i ?? null,
    });

    const cursors = page.rows.map((row) =>
      encodeNumericCursor({
        f: ACTIVITY_CURSOR_FIELD,
        v: row.createdAt.getTime(),
        i: row.id,
      }),
    );
    return {
      rows: page.rows,
      cursors,
      totalCount: page.totalCount,
      hasNextPage: page.hasNextPage,
      endCursor:
        cursors.length > 0 ? (cursors[cursors.length - 1] ?? null) : null,
    };
  },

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

  /**
   * Lists the newest-first activity page for a single target (e.g. one attendee
   * or partner), scoped to its workspace and target. `eventId` is optional:
   * event-scoped targets pass it to additionally constrain the scope, while
   * workspace-scoped targets (partners) omit it. Backed by
   * `activity_log_target_created_idx` (target_type, target_id, created_at desc)
   * and paginated with the shared `WorkspaceActivityCursor`/`ActivityConnection`
   * keyset style. Authorization is enforced by the resolver (target ownership +
   * activity permissions); this read only applies the scope predicate.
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

type ActivityPageRow = {
  id: string | null;
  workspaceId: string | null;
  eventId: string | null;
  actorType: string | null;
  actorUserId: string | null;
  actorLabel: string | null;
  type: string | null;
  summary: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date | string | null;
  totalCount: number | string;
  hasNextPage: boolean | string | null;
};

const loadMemberActivityPage = async (
  db: DbClient,
  args: ListMemberActivityPageArgs & { decodedCursorId: string | null },
): Promise<{
  rows: ActivityLog[];
  totalCount: number;
  hasNextPage: boolean;
}> => {
  const rows = (await db.execute(
    buildMemberActivityPageSql(args),
  )) as unknown as ActivityPageRow[];
  const totalCount = Number(rows[0]?.totalCount ?? 0);
  const rawHasNext = rows[0]?.hasNextPage ?? false;
  const hasNextPage =
    typeof rawHasNext === "boolean" ? rawHasNext : rawHasNext === "true";

  return {
    rows: rows
      .filter((row): row is ActivityPageRow & { id: string } => !!row.id)
      .map(toActivityLogRow),
    totalCount,
    hasNextPage,
  };
};

const buildMemberActivityPageSql = (
  args: ListMemberActivityPageArgs & { decodedCursorId: string | null },
) => {
  const cursorPredicate =
    args.decodedCursorId === null
      ? sql`TRUE`
      : sql`rn > COALESCE(
          (SELECT rn FROM cursor_row),
          (SELECT COALESCE(MAX(rn), 0) FROM ordered_activity)
        )`;

  return sql`
    WITH visible_activity AS (
      SELECT al.*
      FROM activity_log al
      WHERE al.workspace_id = ${args.workspaceId}
        AND (
          al.actor_user_id = ${args.memberUserId}
          OR (al.target_type = 'workspace_member' AND al.target_id = ${args.memberId})
          OR (
            al.target_type = 'event_membership'
            AND al.metadata->>'workspace_membership_id' = ${args.memberId}
          )
          OR (
            al.target_type = 'workspace_invitation'
            AND (
              al.metadata->>'email' = ${args.memberEmail}
              OR al.metadata->>'invited_email' = ${args.memberEmail}
            )
          )
        )
        AND ${buildMemberActivityFilterSql(args.filter)}
        AND (
          (
            al.event_id IS NULL
            AND EXISTS (
              SELECT 1
              FROM workspace_memberships wm
              INNER JOIN roles wr ON wr.id = wm.role_id
              WHERE wm.user_id = ${args.viewerId}
                AND wm.workspace_id = al.workspace_id
                AND wm.status = 'active'
                AND wr.deleted_at IS NULL
                AND wr.permissions ? ${WORKSPACE_ACTIVITY_PERMISSION}
            )
          )
          OR (
            al.event_id IS NOT NULL
            AND EXISTS (
              SELECT 1
              FROM workspace_memberships wm
              INNER JOIN roles wr ON wr.id = wm.role_id
              WHERE wm.user_id = ${args.viewerId}
                AND wm.workspace_id = al.workspace_id
                AND wm.status = 'active'
                AND wr.deleted_at IS NULL
                AND (
                  wr.permissions ? ${EVENT_ACTIVITY_PERMISSION}
                  OR EXISTS (
                    SELECT 1
                    FROM event_memberships em
                    INNER JOIN roles er ON er.id = em.role_id
                    WHERE em.workspace_membership_id = wm.id
                      AND em.event_id = al.event_id
                      AND er.deleted_at IS NULL
                      AND er.permissions ? ${EVENT_ACTIVITY_PERMISSION}
                  )
                )
            )
          )
        )
    ),
    ordered_activity AS (
      SELECT
        al.*,
        ROW_NUMBER() OVER (ORDER BY al.created_at DESC, al.id DESC) AS rn
      FROM visible_activity al
    ),
    cursor_row AS (
      SELECT rn
      FROM ordered_activity
      WHERE id = ${args.decodedCursorId}
      LIMIT 1
    ),
    page AS (
      SELECT *
      FROM ordered_activity
      WHERE ${cursorPredicate}
      ORDER BY rn ASC
      LIMIT ${args.first + 1}
    ),
    total AS (
      SELECT COUNT(*)::integer AS total_count
      FROM visible_activity
    )
    SELECT
      visible_page.id AS "id",
      visible_page.workspace_id AS "workspaceId",
      visible_page.event_id AS "eventId",
      visible_page.actor_type AS "actorType",
      visible_page.actor_user_id AS "actorUserId",
      visible_page.actor_label AS "actorLabel",
      visible_page.type AS "type",
      visible_page.summary AS "summary",
      visible_page.target_type AS "targetType",
      visible_page.target_id AS "targetId",
      visible_page.metadata AS "metadata",
      visible_page.created_at AS "createdAt",
      total.total_count AS "totalCount",
      ((SELECT COUNT(*) FROM page) > ${args.first}) AS "hasNextPage"
    FROM total
    LEFT JOIN (
      SELECT *
      FROM page
      ORDER BY rn ASC
      LIMIT ${args.first}
    ) visible_page ON TRUE
    ORDER BY visible_page.rn ASC
  `;
};

const buildMemberActivityFilterSql = (
  filter: ListMemberActivityFilter | undefined,
) => {
  const clauses = [];
  if (filter?.types !== undefined) {
    clauses.push(
      filter.types.length === 0
        ? sql`FALSE`
        : sql`al.type IN (${sql.join(
            filter.types.map((type) => sql`${type}`),
            sql`, `,
          )})`,
    );
  }
  if (filter?.eventIds !== undefined) {
    clauses.push(
      filter.eventIds.length === 0
        ? sql`FALSE`
        : sql`al.event_id IN (${sql.join(
            filter.eventIds.map((eventId) => sql`${eventId}`),
            sql`, `,
          )})`,
    );
  }
  if (filter?.query) {
    const pattern = `%${filter.query}%`;
    clauses.push(sql`(
      al.summary ILIKE ${pattern}
      OR al.type ILIKE ${pattern}
      OR al.actor_label ILIKE ${pattern}
      OR EXISTS (
        SELECT 1
        FROM events e
        WHERE e.id = al.event_id
          AND e.name ILIKE ${pattern}
      )
    )`);
  }
  if (clauses.length === 0) return sql`TRUE`;
  return sql.join(clauses, sql` AND `);
};

const toActivityLogRow = (
  row: ActivityPageRow & { id: string },
): ActivityLog => ({
  id: row.id,
  workspaceId: required(row.workspaceId, "workspaceId"),
  eventId: row.eventId ?? null,
  actorType: required(row.actorType, "actorType"),
  actorUserId: row.actorUserId ?? null,
  actorLabel: row.actorLabel ?? null,
  type: required(row.type, "type"),
  summary: row.summary ?? "",
  targetType: required(row.targetType, "targetType"),
  targetId: required(row.targetId, "targetId"),
  metadata: row.metadata ?? {},
  createdAt:
    row.createdAt instanceof Date
      ? row.createdAt
      : new Date(required(row.createdAt, "createdAt")),
});

const required = <T>(value: T | null, field: string): T => {
  if (value === null) {
    return throwRepoInvariant(
      "activityLog",
      "listForMemberActivityPage",
      `missing ${field}`,
    );
  }
  return value;
};
