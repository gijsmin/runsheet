import { and, asc, count, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { type AttendeeStatus, attendeeStatusValues } from "../enums";
import { throwRepoInvariant } from "../errors";
import { type Attendee, attendees, type NewAttendee } from "../schema";
import type { DbClient } from "../types";

export type CreateAttendeeInput = Pick<
  NewAttendee,
  "workspaceId" | "eventId" | "guestlistId" | "displayNumber" | "name"
> &
  Partial<
    Pick<
      NewAttendee,
      "source" | "email" | "status" | "createdByUserId" | "updatedByUserId"
    >
  >;

export type UpdateAttendeeInput = Partial<
  Pick<
    NewAttendee,
    "guestlistId" | "name" | "email" | "status" | "updatedByUserId"
  >
>;

export type ListAttendeesFilter = {
  guestlistId?: string;
  status?: AttendeeStatus;
  search?: string;
  includeDeleted?: boolean;
};

export type AttendeesRepository = ReturnType<typeof createAttendeesRepository>;

/**
 * Deterministic keyset cursor for the grouped attendee listing. It encodes the
 * full `(statusOrder, displayNumber, id)` sort tuple so pagination is stable and
 * never skips or duplicates rows across status-group boundaries. The shared
 * `cursor.ts` helpers only carry a single `(field, value, id)` pair and cannot
 * represent this composite key, so the tuple is encoded/decoded locally here.
 */
export type AttendeesConnectionCursor = {
  statusOrder: number;
  displayNumber: number;
  id: string;
};

type SerializedAttendeesCursor = {
  s?: unknown;
  d?: unknown;
  i?: unknown;
};

/** Encodes the grouped-listing keyset cursor as an opaque URL-safe base64 string. */
export const encodeAttendeesCursor = (
  cursor: AttendeesConnectionCursor,
): string =>
  Buffer.from(
    JSON.stringify({
      s: cursor.statusOrder,
      d: cursor.displayNumber,
      i: cursor.id,
    }),
    "utf8",
  ).toString("base64url");

/** Decodes and validates the grouped-listing keyset cursor; returns null when malformed. */
export const decodeAttendeesCursor = (
  cursor: string,
): AttendeesConnectionCursor | null => {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as SerializedAttendeesCursor;
    if (
      typeof parsed.s !== "number" ||
      !Number.isInteger(parsed.s) ||
      typeof parsed.d !== "number" ||
      !Number.isInteger(parsed.d) ||
      typeof parsed.i !== "string" ||
      parsed.i.length === 0
    ) {
      return null;
    }
    return { statusOrder: parsed.s, displayNumber: parsed.d, id: parsed.i };
  } catch {
    return null;
  }
};

export type AttendeesConnectionArgs = {
  eventId: string;
  filter?: ListAttendeesFilter;
  limit: number;
  cursor: AttendeesConnectionCursor | null;
};

export type AttendeesConnectionPage = {
  rows: Attendee[];
  cursors: string[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
};

export type AttendeeStatusCountRow = {
  status: AttendeeStatus;
  count: number;
};

// Default grouped listing order (pending -> approved -> declined) used by the
// event connection; tie-broken by display_number then id for stable pagination.
const statusGroupOrder = sql<number>`case ${attendees.status} when 'pending' then 0 when 'approved' then 1 when 'declined' then 2 else 3 end`;

const statusOrderValue = (status: AttendeeStatus): number => {
  switch (status) {
    case "pending":
      return 0;
    case "approved":
      return 1;
    case "declined":
      return 2;
  }
};

const isAttendeeStatus = (value: unknown): value is AttendeeStatus =>
  typeof value === "string" &&
  (attendeeStatusValues as readonly string[]).includes(value);

const buildListFilters = (args: {
  eventId: string;
  filter?: ListAttendeesFilter | undefined;
  /** Facet counts re-use every base filter except the grouped `status` field. */
  excludeStatus?: boolean;
}) => {
  const filters = [eq(attendees.eventId, args.eventId)];
  if (!args.filter?.includeDeleted) filters.push(isNull(attendees.deletedAt));
  if (args.filter?.guestlistId) {
    filters.push(eq(attendees.guestlistId, args.filter.guestlistId));
  }
  if (!args.excludeStatus && args.filter?.status) {
    filters.push(eq(attendees.status, args.filter.status));
  }
  const search = args.filter?.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    const nameMatch = sql`${attendees.name} ilike ${pattern}`;
    const emailMatch = sql`${attendees.email} ilike ${pattern}`;
    const searchClause = or(nameMatch, emailMatch);
    if (searchClause) filters.push(searchClause);
  }
  return filters;
};

/**
 * Keyset predicate for the grouped order `(statusOrder, displayNumber, id)`:
 * returns rows strictly after the cursor under that lexicographic ordering.
 */
const buildAfterCursorPredicate = (cursor: AttendeesConnectionCursor) =>
  or(
    sql`${statusGroupOrder} > ${cursor.statusOrder}`,
    and(
      sql`${statusGroupOrder} = ${cursor.statusOrder}`,
      sql`${attendees.displayNumber} > ${cursor.displayNumber}`,
    ),
    and(
      sql`${statusGroupOrder} = ${cursor.statusOrder}`,
      eq(attendees.displayNumber, cursor.displayNumber),
      sql`${attendees.id} > ${cursor.id}`,
    ),
  );

const toAttendeesCursor = (row: Attendee): AttendeesConnectionCursor => ({
  statusOrder: statusOrderValue(row.status),
  displayNumber: row.displayNumber,
  id: row.id,
});

/** Repository factory for the `attendees` table. */
export const createAttendeesRepository = (db: DbClient) => ({
  create: (input: CreateAttendeeInput): Promise<Attendee> =>
    db
      .insert(attendees)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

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

  update: (id: string, input: UpdateAttendeeInput): Promise<Attendee> => {
    const patch: Partial<NewAttendee> = { updatedAt: new Date() };
    if (input.guestlistId !== undefined) patch.guestlistId = input.guestlistId;
    if (input.name !== undefined) patch.name = input.name;
    if (input.email !== undefined) patch.email = input.email;
    if (input.status !== undefined) patch.status = input.status;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(attendees)
      .set(patch)
      .where(eq(attendees.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  softDelete: (args: {
    id: string;
    deletedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({
        deletedAt: args.deletedAt ?? new Date(),
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(attendees.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "softDelete",
            "update returned no rows",
          );
        }
        return row;
      }),

  restore: (args: {
    id: string;
    updatedByUserId?: string | null;
  }): Promise<Attendee> =>
    db
      .update(attendees)
      .set({
        deletedAt: null,
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(attendees.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "attendees",
            "restore",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Serializes display-number allocation for one event inside the current transaction. */
  lockEventAttendees: async (eventId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 3::bigint))`,
    );
  },

  /**
   * Allocates the next per-event display number as max(display_number) + 1 over
   * ALL rows incl. soft-deleted (never row count, so deleted numbers are not
   * reused). Run inside the create transaction after `lockEventAttendees`.
   */
  nextDisplayNumberForEvent: (eventId: string): Promise<number> =>
    db
      .select({
        value: sql<number>`coalesce(max(${attendees.displayNumber}), 0) + 1`,
      })
      .from(attendees)
      .where(eq(attendees.eventId, eventId))
      .then(([row]) => Number(row?.value ?? 1)),
});
