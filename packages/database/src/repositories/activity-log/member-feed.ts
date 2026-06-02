import { sql } from "drizzle-orm";
import { decodeNumericCursor, encodeNumericCursor } from "../../cursor";
import { throwRepoInvariant } from "../../errors";
import type { ActivityLog } from "../../schema/activity-log";
import type { DbClient } from "../../types";
import type { ActivityLogConnectionPage } from "../activity-log.repo";

const ACTIVITY_CURSOR_FIELD = "CREATED" as const;
const ACTIVITY_CURSOR_FIELDS = [ACTIVITY_CURSOR_FIELD] as const;
const WORKSPACE_ACTIVITY_PERMISSION = "activity.view";
const EVENT_ACTIVITY_PERMISSION = "event.activity.view";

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

export const createActivityLogMemberFeedRepository = (db: DbClient) => ({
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
