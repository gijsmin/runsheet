import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  ne,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { AttendeeStatus } from "../../enums";
import { type Attendee, attendees, events, guestlists } from "../../schema";
import type { DbClient } from "../../types";
import { encodeAttendeesCursor } from "./cursor";
import {
  buildAfterCursorPredicate,
  buildListFilters,
  isAttendeeStatus,
  statusGroupOrder,
  toAttendeesCursor,
} from "./query";
import type {
  AttendeeStatusCountRow,
  AttendeesConnectionArgs,
  AttendeesConnectionPage,
  LargestEventAttendeeCount,
  ListAttendeesFilter,
} from "./types";

/**
 * Raw, microsecond-precision UTC text for `updated_at`, mirroring the activity
 * feed's cursor technique: postgres.js truncates `timestamptz` to millisecond
 * `Date`s, so the keyset cursor carries this lossless text instead and no rows
 * sharing a millisecond are skipped.
 */
const changeCursorUpdatedAtSql = sql<string>`to_char(${attendees.updatedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

/**
 * How far behind the database clock a resumable change-feed watermark is held.
 *
 * `updated_at` is stamped inside the writing transaction, which opens by taking
 * the attendee's row lock — so a blocked write commits arbitrarily later than
 * the timestamp it carries, and a keyset cursor issued in between would step
 * over it forever. This must therefore exceed the longest attendee write
 * transaction, lock wait included. Re-reading the lag window on every drain is
 * free: the mobile merge is idempotent.
 */
const CHANGE_WATERMARK_LAG_SECONDS = 60;

/** Same wire format as `changeCursorUpdatedAtSql`, so the two compare lexically. */
const safeWatermarkSql = sql<string>`to_char((clock_timestamp() - make_interval(secs => ${CHANGE_WATERMARK_LAG_SECONDS})) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

/**
 * Keyset condition resuming strictly after `(updatedAt, id)` under
 * `ORDER BY updated_at ASC, id ASC`, comparing `updated_at` at full
 * microsecond precision (the cursor carries a `timestamptz` literal).
 */
const buildChangeKeysetCondition = (after: {
  updatedAtIso: string;
  id: string;
}): SQL =>
  or(
    sql`${attendees.updatedAt} > ${after.updatedAtIso}::timestamptz`,
    and(
      sql`${attendees.updatedAt} = ${after.updatedAtIso}::timestamptz`,
      gt(attendees.id, after.id),
    ),
  ) as SQL;

/** Repository fragment for attendee read models, connections, and counts. */
export const createAttendeesReadRepository = (db: DbClient) => ({
  findById: (id: string): Promise<Attendee | null> =>
    db
      .select()
      .from(attendees)
      .where(eq(attendees.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  lockById: (id: string): Promise<Attendee | null> =>
    db
      .select()
      .from(attendees)
      .where(eq(attendees.id, id))
      .limit(1)
      .for("update")
      .then(([row]) => row ?? null),

  /**
   * Single live attendee by external access key (spec 0037). Restricted to
   * non-deleted rows so it rides the partial unique index and never resolves a
   * soft-deleted attendee; a missing/deleted/foreign key returns null.
   */
  findByAccessKey: (accessKey: string): Promise<Attendee | null> =>
    db
      .select()
      .from(attendees)
      .where(
        and(eq(attendees.accessKey, accessKey), isNull(attendees.deletedAt)),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  findByIds: (args: { ids: readonly string[] }): Promise<Attendee[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(attendees)
      .where(inArray(attendees.id, [...args.ids]));
  },

  findByEventAndDisplayNumber: (args: {
    eventId: string;
    displayNumber: number;
  }): Promise<Attendee | null> =>
    db
      .select()
      .from(attendees)
      .where(
        and(
          eq(attendees.eventId, args.eventId),
          eq(attendees.displayNumber, args.displayNumber),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Lists attendees for the event connection in grouped order (status -> display_number -> id). */
  listForEvent: (args: {
    eventId: string;
    filter?: ListAttendeesFilter;
  }): Promise<Attendee[]> =>
    db
      .select()
      .from(attendees)
      .where(and(...buildListFilters(args)))
      .orderBy(
        statusGroupOrder,
        asc(attendees.displayNumber),
        asc(attendees.id),
      ),

  /**
   * Filtered/paginated grouped listing for `Event.attendees`. Orders by status
   * group (pending -> approved -> declined), then display_number, then id, and
   * paginates with a deterministic keyset cursor over that exact tuple. Returns
   * a connection page with per-row cursors, the unfiltered-by-cursor totalCount,
   * and the end cursor. The grouped-listing indexes
   * (event_id, deleted_at, status, display_number, id) back this ordering.
   */
  listConnectionForEvent: async (
    args: AttendeesConnectionArgs,
  ): Promise<AttendeesConnectionPage> => {
    const baseFilters = buildListFilters({
      eventId: args.eventId,
      filter: args.filter,
    });
    const pageFilters = args.cursor
      ? [...baseFilters, buildAfterCursorPredicate(args.cursor)]
      : baseFilters;

    const rows = await db
      .select()
      .from(attendees)
      .where(and(...pageFilters))
      .orderBy(
        statusGroupOrder,
        asc(attendees.displayNumber),
        asc(attendees.id),
      )
      .limit(args.limit + 1);

    const [totalRow] = await db
      .select({ value: count() })
      .from(attendees)
      .where(and(...baseFilters));

    const pageRows = rows.slice(0, args.limit);
    const cursors = pageRows.map((row) =>
      encodeAttendeesCursor(toAttendeesCursor(row)),
    );

    return {
      rows: pageRows,
      cursors,
      totalCount: Number(totalRow?.value ?? 0),
      hasNextPage: rows.length > args.limit,
      endCursor: cursors.at(-1) ?? null,
    };
  },

  /**
   * Per-status facet counts (`GROUP BY status`) for the attendee list. Applies
   * the same base filters as the rows connection (event, workspace via event,
   * guestlist, search, deleted_at honoring includeDeleted) but EXCLUDES
   * `filter.status` so the facet reflects every group regardless of the active
   * status filter. Zero-count statuses are omitted; callers fill the full set.
   * Independent of `first`/`after` — never derived from a loaded page.
   */
  countByStatus: async (args: {
    eventId: string;
    filter?: ListAttendeesFilter;
  }): Promise<AttendeeStatusCountRow[]> => {
    const filters = buildListFilters({
      eventId: args.eventId,
      filter: args.filter,
      excludeStatus: true,
    });
    const rows = await db
      .select({ status: attendees.status, value: count() })
      .from(attendees)
      .where(and(...filters))
      .groupBy(attendees.status);
    return rows
      .filter((row): row is { status: AttendeeStatus; value: number } =>
        isAttendeeStatus(row.status),
      )
      .map((row) => ({ status: row.status, count: Number(row.value) }));
  },

  /**
   * Non-deleted attendee counts grouped by guestlist id, for the event sidebar
   * nav. Counts every status (the sidebar shows total members per guestlist);
   * soft-deleted rows are excluded. Batches the requested ids in one query to
   * back the `attendeeCountByGuestlistId` DataLoader. Guestlist ids are unique
   * per event, so the count is inherently event-scoped.
   */
  countActiveByGuestlistIds: async (args: {
    guestlistIds: readonly string[];
  }): Promise<{ guestlistId: string; count: number }[]> => {
    if (args.guestlistIds.length === 0) return [];
    const rows = await db
      .select({ guestlistId: attendees.guestlistId, value: count() })
      .from(attendees)
      .where(
        and(
          inArray(attendees.guestlistId, [...args.guestlistIds]),
          isNull(attendees.deletedAt),
        ),
      )
      .groupBy(attendees.guestlistId);
    return rows.map((row) => ({
      guestlistId: row.guestlistId,
      count: Number(row.value),
    }));
  },

  /**
   * Non-deleted attendee counts grouped by event id, for the events list
   * "Attendees" column. Counts only attendees in active (non-archived,
   * non-deleted) guestlists so it equals the event sidebar total, which sums the
   * same active guestlists. Batches the requested ids to back the
   * `attendeeCountByEventId` DataLoader.
   */
  countActiveByEventIds: async (args: {
    eventIds: readonly string[];
  }): Promise<{ eventId: string; count: number }[]> => {
    if (args.eventIds.length === 0) return [];
    const rows = await db
      .select({ eventId: attendees.eventId, value: count() })
      .from(attendees)
      .innerJoin(guestlists, eq(attendees.guestlistId, guestlists.id))
      .where(
        and(
          inArray(attendees.eventId, [...args.eventIds]),
          isNull(attendees.deletedAt),
          eq(guestlists.status, "active"),
          isNull(guestlists.deletedAt),
        ),
      )
      .groupBy(attendees.eventId);
    return rows.map((row) => ({
      eventId: row.eventId,
      count: Number(row.value),
    }));
  },

  /**
   * Active-attendee count for the workspace's largest non-archived event, for
   * the `attendees_per_event` plan-limit usage read model. Mirrors the guestlist
   * usage count: excludes soft-deleted attendees and archived/soft-deleted
   * events, and breaks count ties by event name.
   */
  countLargestActiveForWorkspace: async (
    workspaceId: string,
  ): Promise<LargestEventAttendeeCount> => {
    const [row] = await db
      .select({
        eventId: events.id,
        eventName: events.name,
        value: count(attendees.id),
      })
      .from(events)
      .leftJoin(
        attendees,
        and(eq(attendees.eventId, events.id), isNull(attendees.deletedAt)),
      )
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          isNull(events.deletedAt),
          ne(events.status, "archived"),
        ),
      )
      .groupBy(events.id, events.name)
      .orderBy(desc(count(attendees.id)), asc(events.name))
      .limit(1);

    return {
      eventId: row?.eventId ?? null,
      eventName: row?.eventName ?? null,
      count: Number(row?.value ?? 0),
    };
  },

  /**
   * Incremental change feed for the mobile offline sync: every attendee of the
   * event whose `(updated_at, id)` is strictly after the cursor, in ascending
   * order. Soft-deleted rows are INCLUDED — they are the delete tombstones the
   * client applies. Returns per-row microsecond-precision `updated_at` text so
   * the API layer can build lossless cursors, `safeWatermarkIso` for the resume
   * cursor it hands back (see CHANGE_WATERMARK_LAG_SECONDS), and fetches
   * limit+1 for hasNextPage.
   */
  listChangedForEvent: async (args: {
    eventId: string;
    after: { updatedAtIso: string; id: string } | null;
    limit: number;
  }): Promise<{
    rows: Attendee[];
    cursorUpdatedAts: string[];
    safeWatermarkIso: string | null;
    hasNextPage: boolean;
  }> => {
    const filters: SQL[] = [eq(attendees.eventId, args.eventId)];
    if (args.after) filters.push(buildChangeKeysetCondition(args.after));

    const rows = await db
      .select({
        attendee: attendees,
        cursorUpdatedAt: changeCursorUpdatedAtSql,
        safeWatermark: safeWatermarkSql,
      })
      .from(attendees)
      .where(and(...filters))
      .orderBy(asc(attendees.updatedAt), asc(attendees.id))
      .limit(args.limit + 1);

    const page = rows.slice(0, args.limit);
    return {
      rows: page.map((row) => row.attendee),
      cursorUpdatedAts: page.map((row) => row.cursorUpdatedAt),
      safeWatermarkIso: rows[0]?.safeWatermark ?? null,
      hasNextPage: rows.length > args.limit,
    };
  },

  listByEventIds: (args: {
    eventIds: readonly string[];
    includeDeleted?: boolean;
  }): Promise<Attendee[]> => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    const filters = [inArray(attendees.eventId, [...args.eventIds])];
    if (!args.includeDeleted) filters.push(isNull(attendees.deletedAt));
    return db
      .select()
      .from(attendees)
      .where(and(...filters))
      .orderBy(
        statusGroupOrder,
        asc(attendees.displayNumber),
        asc(attendees.id),
      );
  },
});
