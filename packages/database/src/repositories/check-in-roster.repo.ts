import {
  and,
  asc,
  count,
  eq,
  inArray,
  isNull,
  ne,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { AttendeeStatus } from "../enums";
import {
  type Attendee,
  assignedItems,
  attendeeDates,
  attendeeRemarks,
  attendees,
  checkIns,
  guestlists,
} from "../schema";
import type { DbClient } from "../types";
import { encodeAttendeesCursor } from "./attendees/cursor";
import {
  buildAfterCursorPredicate,
  statusGroupOrder,
  toAttendeesCursor,
} from "./attendees/query";
import type { AttendeesConnectionCursor } from "./attendees/types";

/** Internal segment filter (the UI status strip maps to this). */
export type CheckInStateFilterValue =
  | "checked_in"
  | "not_checked_in"
  | "issues";

/** Internal active-date attendance filter (the UI "Showing" chip maps to this). */
export type CheckInDateScopeValue = "everyone" | "attending" | "not_attending";

export type CheckInRosterFilter = {
  search?: string;
  guestlistId?: string;
  /** Active operational check-in date; enables attendance + item-summary scoping. */
  eventDateId?: string;
  status?: AttendeeStatus;
  checkInState?: CheckInStateFilterValue;
  dateScope?: CheckInDateScopeValue;
};

export type CheckInRosterConnectionArgs = {
  workspaceId: string;
  eventId: string;
  filter: CheckInRosterFilter;
  limit: number;
  cursor: AttendeesConnectionCursor | null;
};

export type CheckInRosterConnectionPage = {
  rows: Attendee[];
  cursors: string[];
  /** Fully-filtered result count (all filters, incl. segment dimensions). */
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
};

export type CheckInRosterFacetCounts = {
  total: number;
  checkedIn: number;
  notCheckedIn: number;
  issues: number;
  attending: number;
  notAttending: number;
};

export type CheckInRosterItemSummary = {
  assigned: number;
  issued: number;
  issuable: number;
};

export type CheckInRosterRepository = ReturnType<
  typeof createCheckInRosterRepository
>;

/**
 * Parses an attendee display-id-ish search token to a `display_number`, or null.
 * Accepts a bare number (`21`), a prefixed id (`CRW-21`, `crw 21`), or a compact
 * prefix+number (`CRW21`, alpha prefix ≤ 5). Returns null for arbitrary text so a
 * name search like "Jordan" never spuriously matches a display number. The prefix
 * portion is informational (lookup resolves by event + number; see check-in domain).
 */
export const parseDisplayNumberSearch = (search: string): number | null => {
  const trimmed = search.trim();
  if (/^\d+$/.test(trimmed)) return toDisplayNumber(trimmed);
  if (trimmed.includes("-")) {
    const tail = trimmed.slice(trimmed.lastIndexOf("-") + 1).trim();
    if (/^\d+$/.test(tail)) return toDisplayNumber(tail);
    return null;
  }
  const compact = trimmed.replace(/\s+/g, "");
  const match = /^[a-z]{1,5}(\d+)$/i.exec(compact);
  return match?.[1] ? toDisplayNumber(match[1]) : null;
};

const toDisplayNumber = (value: string): number | null => {
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

/**
 * "Checked in for the active date" — scoped to `eventDateId` when one is active
 * (each date checks in independently); falls back to any active check-in for
 * date-less events (no active date).
 */
const activeCheckInExists = (eventDateId: string | null | undefined): SQL =>
  eventDateId
    ? sql`exists (select 1 from ${checkIns} ci where ci.attendee_id = ${attendees.id} and ci.undone_at is null and ci.event_date_id = ${eventDateId})`
    : sql`exists (select 1 from ${checkIns} ci where ci.attendee_id = ${attendees.id} and ci.undone_at is null)`;

const attendingDateExists = (eventDateId: string): SQL =>
  sql`exists (select 1 from ${attendeeDates} ad where ad.attendee_id = ${attendees.id} and ad.event_date_id = ${eventDateId})`;

const revokedItemExists = (): SQL =>
  sql`exists (select 1 from ${assignedItems} ai where ai.attendee_id = ${attendees.id} and ai.deleted_at is null and ai.status = 'revoked')`;

/** ISSUES = attendee not approved (pending/declined) OR any active item revoked. */
const issuesPredicate = (): SQL =>
  or(ne(attendees.status, "approved"), revokedItemExists()) as SQL;

/** Base WHERE: workspace + event scope + soft-delete + guestlist/status/search filters. */
const buildBaseFilters = (
  workspaceId: string,
  eventId: string,
  filter: CheckInRosterFilter,
): (SQL | undefined)[] => {
  const filters: (SQL | undefined)[] = [
    eq(attendees.workspaceId, workspaceId),
    eq(attendees.eventId, eventId),
    isNull(attendees.deletedAt),
  ];
  if (filter.guestlistId) {
    filters.push(eq(attendees.guestlistId, filter.guestlistId));
  }
  if (filter.status) filters.push(eq(attendees.status, filter.status));
  const search = filter.search?.trim().replace(/\s+/g, " ");
  if (search) {
    const pattern = `%${search}%`;
    const clauses: SQL[] = [
      sql`${attendees.name} ilike ${pattern}`,
      sql`${attendees.email} ilike ${pattern}`,
      sql`exists (select 1 from ${guestlists} g where g.id = ${attendees.guestlistId} and g.name ilike ${pattern})`,
    ];
    const displayNumber = parseDisplayNumberSearch(search);
    if (displayNumber !== null) {
      clauses.push(eq(attendees.displayNumber, displayNumber));
    }
    const searchClause = or(...clauses);
    if (searchClause) filters.push(searchClause);
  }
  return filters;
};

/** Active-date attendance predicate (skipped without an active date / EVERYONE). */
const dateScopePredicate = (filter: CheckInRosterFilter): SQL | undefined => {
  if (
    !filter.eventDateId ||
    !filter.dateScope ||
    filter.dateScope === "everyone"
  ) {
    return undefined;
  }
  const attending = attendingDateExists(filter.eventDateId);
  return filter.dateScope === "attending"
    ? attending
    : (sql`not ${attending}` as SQL);
};

/** Check-in-state segment predicate. */
const checkInStatePredicate = (
  filter: CheckInRosterFilter,
): SQL | undefined => {
  switch (filter.checkInState) {
    case "checked_in":
      return activeCheckInExists(filter.eventDateId);
    case "not_checked_in":
      return sql`not ${activeCheckInExists(filter.eventDateId)}` as SQL;
    case "issues":
      return issuesPredicate();
    default:
      return undefined;
  }
};

/**
 * Repository for the live check-in roster (0035). Reuses the attendee grouped
 * keyset order/cursor (`statusGroupOrder` → `display_number` → `id`) so
 * pagination is stable and never skips/duplicates rows, and adds check-in-state
 * and active-date attendance filters plus the faceted counts the UI needs. Counts
 * (remarks + per-date item progress) are batched per page — never per-row.
 */
export const createCheckInRosterRepository = (db: DbClient) => ({
  /** One cursor page of the roster + the fully-filtered total. */
  listRosterConnectionForEvent: async (
    args: CheckInRosterConnectionArgs,
  ): Promise<CheckInRosterConnectionPage> => {
    const where: (SQL | undefined)[] = [
      ...buildBaseFilters(args.workspaceId, args.eventId, args.filter),
      dateScopePredicate(args.filter),
      checkInStatePredicate(args.filter),
    ];
    const pageWhere = args.cursor
      ? [...where, buildAfterCursorPredicate(args.cursor)]
      : where;

    const rows = await db
      .select()
      .from(attendees)
      .where(and(...pageWhere))
      .orderBy(
        statusGroupOrder,
        asc(attendees.displayNumber),
        asc(attendees.id),
      )
      .limit(args.limit + 1);

    const [totalRow] = await db
      .select({ value: count() })
      .from(attendees)
      .where(and(...where));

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
   * Faceted counts for the current filter context. Check-in-state facets exclude
   * the active `checkInState` (but include `dateScope`); attendance facets
   * exclude `dateScope` (but include `checkInState`); `total` excludes both
   * segment dimensions. Independent of `first`/`after` — never derived from a page.
   */
  countRosterFacets: async (args: {
    workspaceId: string;
    eventId: string;
    filter: CheckInRosterFilter;
  }): Promise<CheckInRosterFacetCounts> => {
    const base = buildBaseFilters(args.workspaceId, args.eventId, args.filter);
    const dateScope = dateScopePredicate(args.filter);
    const checkInState = checkInStatePredicate(args.filter);

    const stateContext = dateScope ? [...base, dateScope] : base;
    const attendanceContext = checkInState ? [...base, checkInState] : base;
    const attendanceExists = args.filter.eventDateId
      ? attendingDateExists(args.filter.eventDateId)
      : null;

    // The three aggregate scans are independent — run them in one round-trip.
    const [[stateRow], attendanceRows, [totalRow]] = await Promise.all([
      db
        .select({
          checkedIn: sql<number>`count(*) filter (where ${activeCheckInExists(args.filter.eventDateId)})`,
          notCheckedIn: sql<number>`count(*) filter (where not ${activeCheckInExists(args.filter.eventDateId)})`,
          issues: sql<number>`count(*) filter (where ${issuesPredicate()})`,
        })
        .from(attendees)
        .where(and(...stateContext)),
      attendanceExists
        ? db
            .select({
              attending: sql<number>`count(*) filter (where ${attendanceExists})`,
              notAttending: sql<number>`count(*) filter (where not ${attendanceExists})`,
            })
            .from(attendees)
            .where(and(...attendanceContext))
        : Promise.resolve<{ attending: number; notAttending: number }[]>([]),
      db
        .select({ value: count() })
        .from(attendees)
        .where(and(...base)),
    ]);
    const dateRow = attendanceRows[0];

    return {
      total: Number(totalRow?.value ?? 0),
      checkedIn: Number(stateRow?.checkedIn ?? 0),
      notCheckedIn: Number(stateRow?.notCheckedIn ?? 0),
      issues: Number(stateRow?.issues ?? 0),
      attending: Number(dateRow?.attending ?? 0),
      notAttending: Number(dateRow?.notAttending ?? 0),
    };
  },

  /**
   * Per-attendee item issue progress for the active date, batched for one page.
   * `assigned` = active (pending+approved) copies valid for the date; `issued` =
   * approved copies already issued; `issuable` = approved copies not yet issued.
   * Without an active date (single-date events) all active copies are in scope.
   */
  itemSummariesByAttendeeIds: async (args: {
    attendeeIds: readonly string[];
    eventDateId: string | null;
  }): Promise<Map<string, CheckInRosterItemSummary>> => {
    if (args.attendeeIds.length === 0) return new Map();
    const where: (SQL | undefined)[] = [
      inArray(assignedItems.attendeeId, [...args.attendeeIds]),
      // Attendee-keyed check-in surface: order-scoped rows (spec 0032) are
      // never issuable here.
      eq(assignedItems.scope, "attendee"),
      isNull(assignedItems.deletedAt),
      inArray(assignedItems.status, ["pending", "approved"]),
    ];
    if (args.eventDateId) {
      where.push(
        or(
          isNull(assignedItems.eventDateId),
          eq(assignedItems.eventDateId, args.eventDateId),
        ),
      );
    }
    const rows = await db
      .select({
        attendeeId: assignedItems.attendeeId,
        assigned: count(),
        issued: sql<number>`count(*) filter (where ${assignedItems.status} = 'approved' and ${assignedItems.issuedAt} is not null)`,
        issuable: sql<number>`count(*) filter (where ${assignedItems.status} = 'approved' and ${assignedItems.issuedAt} is null)`,
      })
      .from(assignedItems)
      .where(and(...where))
      .groupBy(assignedItems.attendeeId);

    return new Map(
      rows.flatMap((row) =>
        row.attendeeId
          ? [
              [
                row.attendeeId,
                {
                  assigned: Number(row.assigned),
                  issued: Number(row.issued),
                  issuable: Number(row.issuable),
                },
              ] as const,
            ]
          : [],
      ),
    );
  },

  /** Non-deleted remark counts for one page of attendees, batched. */
  remarkCountsByAttendeeIds: async (
    attendeeIds: readonly string[],
  ): Promise<Map<string, number>> => {
    if (attendeeIds.length === 0) return new Map();
    const rows = await db
      .select({ attendeeId: attendeeRemarks.attendeeId, value: count() })
      .from(attendeeRemarks)
      .where(
        and(
          inArray(attendeeRemarks.attendeeId, [...attendeeIds]),
          isNull(attendeeRemarks.deletedAt),
        ),
      )
      .groupBy(attendeeRemarks.attendeeId);
    return new Map(rows.map((row) => [row.attendeeId, Number(row.value)]));
  },
});
