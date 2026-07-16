import { inArray, sql } from "drizzle-orm";
import { decodeNumericCursor, encodeNumericCursor } from "../../cursor";
import type { Event } from "../../schema";
import { events } from "../../schema";
import type { DbClient } from "../../types";
import type {
  EventConnectionScheduleState,
  EventConnectionSortDirection,
  EventConnectionSortField,
  EventsConnectionPage,
  ListConnectionForWorkspaceArgs,
} from "./types";

const EVENT_CURSOR_FIELDS = ["DATE", "UPDATED"] as const;
const EVENT_VIEW_PERMISSION = "event.view";
const MAX_SAFE_SORT_VALUE = 9_007_199_254_740_991;

/**
 * `event.view` visibility for one viewer against the row alias `e`: an active
 * workspace membership whose role grants it workspace-wide, or a per-event
 * membership on that event. The single source for list and count queries.
 */
const viewerCanSeeEventSql = (viewerId: string) => sql`EXISTS (
  SELECT 1
  FROM workspace_memberships wm
  INNER JOIN roles wr ON wr.id = wm.role_id
  WHERE wm.user_id = ${viewerId}
    AND wm.workspace_id = e.workspace_id
    AND wm.status = 'active'
    AND wr.deleted_at IS NULL
    AND (
      wr.permissions ? ${EVENT_VIEW_PERMISSION}
      OR EXISTS (
        SELECT 1
        FROM event_memberships em
        INNER JOIN roles er ON er.id = em.role_id
        WHERE em.workspace_membership_id = wm.id
          AND em.event_id = e.id
          AND er.deleted_at IS NULL
          AND er.permissions ? ${EVENT_VIEW_PERMISSION}
      )
    )
)`;

/** Builds permission-filtered event connection repository methods. */
export const createEventConnectionRepository = (db: DbClient) => ({
  /**
   * Viewer-visible, non-deleted event count for a workspace (the mobile
   * workspace list's "N events" subtitle). Reuses the connection's
   * visibility predicate so it can never leak events the list would hide.
   */
  // ponytail: one query per membership; dataloader if memberships grow past ~10
  countVisibleForWorkspace: async (args: {
    workspaceId: string;
    viewerId: string;
  }): Promise<number> => {
    const result = await db.execute(sql`
      SELECT COUNT(*)::integer AS count
      FROM events e
      WHERE e.workspace_id = ${args.workspaceId}
        AND e.deleted_at IS NULL
        AND ${viewerCanSeeEventSql(args.viewerId)}
    `);
    const rows = result as unknown as Array<{ count: number | string }>;
    return Number(rows[0]?.count ?? 0);
  },
  /**
   * Cursor-paginated, permission-filtered events for the dashboard
   * `events(workspaceSlug, …)` connection. Permission filtering is applied
   * before page slicing so a returned page is always full when `hasNextPage`
   * is true. `totalCount` reflects the entire permission-filtered slice for
   * the requested filter, not just the current page.
   */
  listConnectionForWorkspace: async (
    args: ListConnectionForWorkspaceArgs,
  ): Promise<EventsConnectionPage> => {
    const decodedCursor = args.after
      ? decodeNumericCursor(args.after, EVENT_CURSOR_FIELDS, args.sort.field)
      : null;
    const page = await loadVisibleEventConnectionPage(db, {
      ...args,
      decodedCursorId: decodedCursor?.i ?? null,
    });
    const totalCount = page.totalCount;
    if (totalCount === 0 || page.entries.length === 0) {
      return {
        rows: [],
        cursors: [],
        totalCount,
        hasNextPage: false,
        endCursor: null,
      };
    }

    const sliceIds = page.entries.map((entry) => entry.id);
    const rowsById = await loadEventsByIdInOrder(db, sliceIds);
    const cursors = page.entries.map((entry) =>
      encodeNumericCursor({
        f: args.sort.field,
        v: entry.sortValue,
        i: entry.id,
      }),
    );
    const endCursor =
      cursors.length > 0 ? (cursors[cursors.length - 1] ?? null) : null;
    return {
      rows: rowsById,
      cursors,
      totalCount,
      hasNextPage: page.hasNextPage,
      endCursor,
    };
  },
});

type EventConnectionPageEntry = {
  id: string;
  sortValue: number;
};

type EventConnectionPageRow = {
  id: string | null;
  sortValue: number | string | null;
  totalCount: number | string;
  hasNextPage: boolean | string | null;
};

const loadVisibleEventConnectionPage = async (
  db: DbClient,
  args: ListConnectionForWorkspaceArgs & { decodedCursorId: string | null },
): Promise<{
  entries: EventConnectionPageEntry[];
  totalCount: number;
  hasNextPage: boolean;
}> => {
  const rows = (await db.execute(
    buildVisibleEventConnectionSql(args),
  )) as unknown as EventConnectionPageRow[];
  const totalCount = Number(rows[0]?.totalCount ?? 0);
  const entries = rows
    .filter((row): row is EventConnectionPageRow & { id: string } => !!row.id)
    .map((row) => ({
      id: row.id,
      sortValue: Number(row.sortValue ?? 0),
    }));
  const rawHasNext = rows[0]?.hasNextPage ?? false;
  const hasNextPage =
    typeof rawHasNext === "boolean" ? rawHasNext : rawHasNext === "true";
  return { entries, totalCount, hasNextPage };
};

const buildVisibleEventConnectionSql = (
  args: ListConnectionForWorkspaceArgs & { decodedCursorId: string | null },
) => {
  const now = args.now ?? new Date();
  const filters = [
    sql`e.workspace_id = ${args.workspaceId}`,
    sql`e.deleted_at IS NULL`,
    buildStatusFilter(args.filter),
  ];
  if (args.filter.search) {
    filters.push(sql`e.name ILIKE ${`%${args.filter.search}%`}`);
  }

  const scheduleHaving = buildScheduleStateHaving(
    args.filter.scheduleState,
    now,
  );
  const updatedSortValue = sql`(EXTRACT(EPOCH FROM updated_at) * 1000)::double precision`;
  const dateSortValue = sql`COALESCE((EXTRACT(EPOCH FROM min_starts_at) * 1000)::double precision, ${MAX_SAFE_SORT_VALUE})`;
  const sortValue =
    args.sort.field === "UPDATED" ? updatedSortValue : dateSortValue;
  const orderBy = buildEventConnectionOrderBy(args.sort);
  const cursorPredicate =
    args.decodedCursorId === null
      ? sql`TRUE`
      : sql`rn > COALESCE(
          (SELECT rn FROM cursor_row),
          (SELECT COALESCE(MAX(rn), 0) FROM ordered_events)
        )`;

  return sql`
    WITH visible_events AS (
      SELECT
        e.id,
        e.updated_at,
        MIN(ed.starts_at) AS min_starts_at,
        MAX(ed.ends_at) AS max_ends_at
      FROM events e
      LEFT JOIN event_dates ed ON ed.event_id = e.id
      WHERE ${sql.join(filters, sql` AND `)}
        AND ${viewerCanSeeEventSql(args.viewerId)}
      GROUP BY e.id, e.updated_at
      ${scheduleHaving}
    ),
    ordered_events AS (
      SELECT
        id,
        ${sortValue} AS sort_value,
        ROW_NUMBER() OVER (${orderBy}) AS rn
      FROM visible_events
    ),
    cursor_row AS (
      SELECT rn
      FROM ordered_events
      WHERE id = ${args.decodedCursorId}
      LIMIT 1
    ),
    page AS (
      SELECT id, sort_value, rn
      FROM ordered_events
      WHERE ${cursorPredicate}
      ORDER BY rn ASC
      LIMIT ${args.first + 1}
    ),
    total AS (
      SELECT COUNT(*)::integer AS total_count
      FROM visible_events
    )
    SELECT
      visible_page.id AS "id",
      visible_page.sort_value AS "sortValue",
      total.total_count AS "totalCount",
      ((SELECT COUNT(*) FROM page) > ${args.first}) AS "hasNextPage"
    FROM total
    LEFT JOIN (
      SELECT id, sort_value, rn
      FROM page
      ORDER BY rn ASC
      LIMIT ${args.first}
    ) visible_page ON TRUE
    ORDER BY visible_page.rn ASC
  `;
};

const buildStatusFilter = (
  filter: ListConnectionForWorkspaceArgs["filter"],
) => {
  if (filter.scheduleState) return sql`e.status = 'active'`;
  if (filter.status) return sql`e.status = ${filter.status}`;
  return sql`e.status IN ('draft', 'active')`;
};

const buildScheduleStateHaving = (
  scheduleState: EventConnectionScheduleState | undefined,
  now: Date,
) => {
  const nowParam = now.toISOString();
  switch (scheduleState) {
    case "UPCOMING":
      return sql`HAVING MIN(ed.starts_at) > ${nowParam}::timestamptz`;
    case "CURRENT":
      return sql`HAVING MIN(ed.starts_at) <= ${nowParam}::timestamptz AND MAX(ed.ends_at) >= ${nowParam}::timestamptz`;
    case "PAST":
      return sql`HAVING MAX(ed.ends_at) < ${nowParam}::timestamptz`;
    default:
      return sql``;
  }
};

const buildEventConnectionOrderBy = (sort: {
  field: EventConnectionSortField;
  direction: EventConnectionSortDirection;
}) => {
  const direction = sort.direction === "ASC" ? sql`ASC` : sql`DESC`;
  if (sort.field === "UPDATED") {
    return sql`ORDER BY updated_at ${direction}, id ${direction}`;
  }
  return sql`ORDER BY (min_starts_at IS NULL) ASC, min_starts_at ${direction}, id ${direction}`;
};

const loadEventsByIdInOrder = async (
  db: DbClient,
  ids: readonly string[],
): Promise<Event[]> => {
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(events)
    .where(inArray(events.id, [...ids]));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const ordered: Event[] = [];
  for (const id of ids) {
    const row = byId.get(id);
    if (row) ordered.push(row);
  }
  return ordered;
};
