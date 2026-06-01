import { and, asc, count, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { EventStatus } from "../../enums";
import { throwRepoInvariant } from "../../errors";
import type { Event, NewEvent } from "../../schema";
import { events, files } from "../../schema";
import type { DbClient } from "../../types";
import type { CreateEventInput, UpdateEventFieldsInput } from "./types";

/** Builds standard event CRUD, lookup, and usage-count repository methods. */
export const createEventCoreRepository = (db: DbClient) => ({
  /** Inserts an event row; status defaults to `draft` via schema default. */
  create: (input: CreateEventInput): Promise<Event> =>
    db
      .insert(events)
      .values(input)
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "events",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Inserts an event, returning null when `(workspace_id, slug)` is taken (ON CONFLICT DO NOTHING keeps the transaction usable for a retry). */
  createIfSlugAvailable: (
    input: CreateEventInput & { slug: string },
  ): Promise<Event | null> =>
    db
      .insert(events)
      .values(input)
      .onConflictDoNothing({ target: [events.workspaceId, events.slug] })
      .returning()
      .then(([row]) => row ?? null),

  /** Finds any event by id (including deleted); returns null when missing. */
  findById: (id: string): Promise<Event | null> =>
    db
      .select()
      .from(events)
      .where(eq(events.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a non-deleted event by workspace and exact name; returns null when missing. */
  findActiveByWorkspaceAndName: (args: {
    workspaceId: string;
    name: string;
  }): Promise<Event | null> =>
    db
      .select()
      .from(events)
      .where(
        and(
          eq(events.workspaceId, args.workspaceId),
          eq(events.name, args.name),
          isNull(events.deletedAt),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds a non-deleted event by workspace and slug (any status); returns null when missing. */
  findNonDeletedByWorkspaceAndSlug: (args: {
    workspaceId: string;
    slug: string;
  }): Promise<Event | null> =>
    db
      .select()
      .from(events)
      .where(
        and(
          eq(events.workspaceId, args.workspaceId),
          eq(events.slug, args.slug),
          isNull(events.deletedAt),
        ),
      )
      .limit(1)
      .then(([row]) => row ?? null),

  /** Whether a slug is taken in a workspace, counting all rows incl. soft-deleted (mirrors the unique index); `excludeEventId` skips the current event. */
  existsByWorkspaceAndSlug: (args: {
    workspaceId: string;
    slug: string;
    excludeEventId?: string;
  }): Promise<boolean> => {
    const filters = [
      eq(events.workspaceId, args.workspaceId),
      eq(events.slug, args.slug),
    ];
    if (args.excludeEventId !== undefined) {
      filters.push(ne(events.id, args.excludeEventId));
    }
    return db
      .select({ value: count() })
      .from(events)
      .where(and(...filters))
      .then(([row]) => Number(row?.value ?? 0) > 0);
  },

  /** Finds events by id; returns matching rows in no particular order. */
  findByIds: (args: { ids: readonly string[] }): Promise<Event[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(events)
      .where(inArray(events.id, [...args.ids]));
  },

  /** Lists events for a workspace; excludes deleted by default, optionally filters by status. */
  listForWorkspace: (options: {
    workspaceId: string;
    filter?: { status?: EventStatus; includeDeleted?: boolean };
  }): Promise<Event[]> => {
    const filters = [eq(events.workspaceId, options.workspaceId)];
    if (!options.filter?.includeDeleted) {
      filters.push(isNull(events.deletedAt));
    }
    if (options.filter?.status) {
      filters.push(eq(events.status, options.filter.status));
    }
    return db
      .select()
      .from(events)
      .where(and(...filters))
      .orderBy(asc(events.createdAt));
  },

  /** Lists workspace events restricted to an explicit id set; excludes deleted rows by default. */
  listForWorkspaceByIds: (args: {
    workspaceId: string;
    ids: readonly string[];
    status?: EventStatus;
    includeDeleted?: boolean;
  }): Promise<Event[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    const filters = [
      eq(events.workspaceId, args.workspaceId),
      inArray(events.id, [...args.ids]),
    ];
    if (!args.includeDeleted) filters.push(isNull(events.deletedAt));
    if (args.status) filters.push(eq(events.status, args.status));
    return db
      .select()
      .from(events)
      .where(and(...filters))
      .orderBy(asc(events.createdAt));
  },

  /** Counts non-deleted, non-archived events for billing usage display. */
  countActiveForBillingUsage: (workspaceId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(events)
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          isNull(events.deletedAt),
          ne(events.status, "archived"),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  /** Serializes event-scoped limit checks and writes inside the current transaction. */
  lockEvent: async (eventId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 0::bigint))`,
    );
  },

  /** Updates an event's mutable fields; the caller decides which fields are present. */
  updateFields: (id: string, input: UpdateEventFieldsInput): Promise<Event> => {
    const patch: Partial<NewEvent> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.slug !== undefined) patch.slug = input.slug;
    if (input.description !== undefined) patch.description = input.description;
    if (input.location !== undefined) patch.location = input.location;
    if (input.timezone !== undefined) patch.timezone = input.timezone;
    if (input.updatedBy !== undefined) patch.updatedBy = input.updatedBy;
    return db
      .update(events)
      .set(patch)
      .where(eq(events.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "events",
            "updateFields",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Sets an event's `status` (and optional `archivedAt`) without validating transitions. */
  setStatus: (args: {
    id: string;
    status: EventStatus;
    archivedAt?: Date | null;
    updatedAt?: Date;
    updatedBy?: string | null;
  }): Promise<Event> => {
    const patch: Partial<NewEvent> = {
      status: args.status,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.archivedAt !== undefined) patch.archivedAt = args.archivedAt;
    if (args.updatedBy !== undefined) patch.updatedBy = args.updatedBy;
    return db
      .update(events)
      .set(patch)
      .where(eq(events.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "events",
            "setStatus",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Sets or clears `deletedAt` on an event; pass null to restore. */
  setDeletedAt: (args: {
    id: string;
    deletedAt: Date | null;
    updatedAt?: Date;
    updatedBy?: string | null;
  }): Promise<Event> => {
    const patch: Partial<NewEvent> = {
      deletedAt: args.deletedAt,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.updatedBy !== undefined) patch.updatedBy = args.updatedBy;
    return db
      .update(events)
      .set(patch)
      .where(eq(events.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "events",
            "setDeletedAt",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Sets or clears the event image file FK, guarded so deleted/non-uploaded files cannot be linked during races. */
  setImageFileId: (args: {
    id: string;
    fileId: string | null;
    updatedAt?: Date;
    updatedBy?: string | null;
  }): Promise<Event | null> => {
    const patch: Partial<NewEvent> = {
      imageFileId: args.fileId,
      updatedAt: args.updatedAt ?? new Date(),
    };
    if (args.updatedBy !== undefined) patch.updatedBy = args.updatedBy;
    return db
      .update(events)
      .set(patch)
      .where(
        sql`${events.id} = ${args.id} AND (${args.fileId}::uuid IS NULL OR EXISTS (
          SELECT 1 FROM ${files}
          WHERE ${files.id} = ${args.fileId}
            AND ${files.kind} = 'event_image'
            AND ${files.workspaceId} = ${events.workspaceId}
            AND ${files.eventId} = ${events.id}
            AND ${files.status} = 'uploaded'
            AND ${files.deletedAt} IS NULL
        ))`,
      )
      .returning()
      .then(([row]) => row ?? null);
  },
});
