import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  ne,
  sql,
} from "drizzle-orm";
import type { ItemStatus } from "../enums";
import { throwRepoInvariant } from "../errors";
import { type Item, items, type NewItem } from "../schema";
import type { DbClient } from "../types";

export type CreateItemInput = Pick<
  NewItem,
  "workspaceId" | "eventId" | "name" | "category" | "appliesToMode"
> &
  Partial<
    Pick<
      NewItem,
      | "description"
      | "assignmentScope"
      | "quantityLimitMode"
      | "quantityLimit"
      | "color"
      | "icon"
      | "createdByUserId"
      | "updatedByUserId"
    >
  >;

export type UpdateItemInput = Partial<
  Pick<
    NewItem,
    | "name"
    | "description"
    | "category"
    | "appliesToMode"
    | "assignmentScope"
    | "quantityLimitMode"
    | "quantityLimit"
    | "color"
    | "icon"
    | "updatedByUserId"
  >
>;

export type ListItemsFilter = {
  status?: ItemStatus;
  includeDeleted?: boolean;
  includeArchived?: boolean;
};

export type ItemsRepository = ReturnType<typeof createItemsRepository>;

/** Repository factory for the `items` table. */
export const createItemsRepository = (db: DbClient) => ({
  /** Inserts an item definition row. */
  create: async (input: CreateItemInput): Promise<Item> =>
    db
      .insert(items)
      .values({
        ...input,
        assignmentScope: input.assignmentScope ?? "attendees",
        quantityLimitMode:
          input.quantityLimitMode ??
          (input.quantityLimit === null || input.quantityLimit === undefined
            ? "unlimited"
            : "total"),
        sortOrder: await nextSortOrderForEvent(db, input.eventId),
      })
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "items",
            "create",
            "insert returned no rows",
          );
        }
        return row;
      }),

  /** Finds an item definition by id; returns null when missing. */
  findById: (id: string): Promise<Item | null> =>
    db
      .select()
      .from(items)
      .where(eq(items.id, id))
      .limit(1)
      .then(([row]) => row ?? null),

  /** Finds item definitions by ids without filtering lifecycle state. */
  findByIds: (args: { ids: readonly string[] }): Promise<Item[]> => {
    if (args.ids.length === 0) return Promise.resolve([]);
    return db
      .select()
      .from(items)
      .where(inArray(items.id, [...args.ids]));
  },

  /** Finds an item definition by case-folded name within one event. */
  findByEventAndName: (args: {
    eventId: string;
    name: string;
    excludeItemId?: string;
  }): Promise<Item | null> => {
    const filters = [
      eq(items.eventId, args.eventId),
      sql`lower(${items.name}) = lower(${args.name})`,
    ];
    if (args.excludeItemId) filters.push(ne(items.id, args.excludeItemId));
    return db
      .select()
      .from(items)
      .where(and(...filters))
      .limit(1)
      .then(([row]) => row ?? null);
  },

  /** Lists item definitions for an event using status/deleted filters and deterministic order. */
  listForEvent: (args: {
    eventId: string;
    filter?: ListItemsFilter;
  }): Promise<Item[]> => {
    const filters = [eq(items.eventId, args.eventId)];
    if (!args.filter?.includeDeleted) filters.push(isNull(items.deletedAt));
    if (args.filter?.status) {
      filters.push(eq(items.status, args.filter.status));
    } else if (!args.filter?.includeArchived) {
      filters.push(eq(items.status, "active"));
    }
    return db
      .select()
      .from(items)
      .where(and(...filters))
      .orderBy(asc(items.sortOrder), asc(items.name), asc(items.id));
  },

  /** Lists item definitions for multiple events for request-scoped batching. */
  listByEventIds: (args: {
    eventIds: readonly string[];
    includeArchived?: boolean;
  }): Promise<Item[]> => {
    if (args.eventIds.length === 0) return Promise.resolve([]);
    const filters = [
      inArray(items.eventId, [...args.eventIds]),
      isNull(items.deletedAt),
    ];
    if (!args.includeArchived) filters.push(eq(items.status, "active"));
    return db
      .select()
      .from(items)
      .where(and(...filters))
      .orderBy(asc(items.sortOrder), asc(items.name), asc(items.id));
  },

  /** Counts active, non-deleted item definitions for an event. */
  countForEvent: (eventId: string): Promise<number> =>
    db
      .select({ value: count() })
      .from(items)
      .where(
        and(
          eq(items.eventId, eventId),
          eq(items.status, "active"),
          isNull(items.deletedAt),
        ),
      )
      .then(([row]) => Number(row?.value ?? 0)),

  /** Returns the next append sort order for an event's active, non-deleted item definitions. */
  nextSortOrderForEvent: (eventId: string): Promise<number> =>
    nextSortOrderForEvent(db, eventId),

  /** Updates an item definition's mutable fields; only supplied fields are written. */
  update: (id: string, input: UpdateItemInput): Promise<Item> => {
    const patch: Partial<NewItem> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.category !== undefined) patch.category = input.category;
    if (input.appliesToMode !== undefined) {
      patch.appliesToMode = input.appliesToMode;
    }
    if (input.assignmentScope !== undefined) {
      patch.assignmentScope = input.assignmentScope;
    }
    if (input.quantityLimitMode !== undefined) {
      patch.quantityLimitMode = input.quantityLimitMode;
    }
    if (input.quantityLimit !== undefined) {
      patch.quantityLimit = input.quantityLimit;
    }
    if (input.color !== undefined) patch.color = input.color;
    if (input.icon !== undefined) patch.icon = input.icon;
    if (input.updatedByUserId !== undefined) {
      patch.updatedByUserId = input.updatedByUserId;
    }
    return db
      .update(items)
      .set(patch)
      .where(eq(items.id, id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "items",
            "update",
            "update returned no rows",
          );
        }
        return row;
      });
  },

  /** Archives an active item definition without renumbering active siblings. */
  archive: (args: {
    id: string;
    archivedAt?: Date;
    updatedByUserId?: string | null;
  }): Promise<Item> =>
    db
      .update(items)
      .set({
        status: "archived",
        archivedAt: args.archivedAt ?? new Date(),
        updatedAt: new Date(),
        ...(args.updatedByUserId !== undefined
          ? { updatedByUserId: args.updatedByUserId }
          : {}),
      })
      .where(eq(items.id, args.id))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "items",
            "archive",
            "update returned no rows",
          );
        }
        return row;
      }),

  /** Restores an archived item definition and appends it to the active sibling order. */
  restore: (args: {
    id: string;
    updatedByUserId?: string | null;
  }): Promise<Item> =>
    db
      .select({ eventId: items.eventId })
      .from(items)
      .where(eq(items.id, args.id))
      .limit(1)
      .then(([current]) => {
        if (!current) {
          return throwRepoInvariant(
            "items",
            "restore",
            "select returned no rows",
          );
        }
        return nextSortOrderForEvent(db, current.eventId);
      })
      .then((sortOrder) =>
        db
          .update(items)
          .set({
            status: "active",
            archivedAt: null,
            sortOrder,
            updatedAt: new Date(),
            ...(args.updatedByUserId !== undefined
              ? { updatedByUserId: args.updatedByUserId }
              : {}),
          })
          .where(eq(items.id, args.id))
          .returning()
          .then(([row]) => {
            if (!row) {
              return throwRepoInvariant(
                "items",
                "restore",
                "update returned no rows",
              );
            }
            return row;
          }),
      ),

  /** Lists active, non-deleted item definitions in current reorder order. */
  listActiveSiblingsForReorder: (eventId: string): Promise<Item[]> =>
    db
      .select()
      .from(items)
      .where(
        and(
          eq(items.eventId, eventId),
          eq(items.status, "active"),
          isNull(items.deletedAt),
        ),
      )
      .orderBy(asc(items.sortOrder), asc(items.name), asc(items.id)),

  /** Rewrites contiguous sort_order values for active item definitions. */
  reorder: async (args: {
    eventId: string;
    orderedIds: readonly string[];
    updatedByUserId?: string | null;
  }): Promise<Item[]> => {
    const current = await db
      .select()
      .from(items)
      .where(
        and(
          eq(items.eventId, args.eventId),
          eq(items.status, "active"),
          isNull(items.deletedAt),
        ),
      )
      .orderBy(asc(items.sortOrder), asc(items.name), asc(items.id));
    if (
      current.map((row) => row.id).join("\0") === args.orderedIds.join("\0")
    ) {
      return current;
    }

    assertExactReorderSet(
      args.orderedIds,
      current.map((row) => row.id),
    );

    const rows: Item[] = [];
    for (let index = 0; index < args.orderedIds.length; index++) {
      const [row] = await db
        .update(items)
        .set({
          sortOrder: index,
          updatedAt: new Date(),
          ...(args.updatedByUserId !== undefined
            ? { updatedByUserId: args.updatedByUserId }
            : {}),
        })
        .where(
          and(
            eq(items.id, args.orderedIds[index] ?? ""),
            eq(items.eventId, args.eventId),
            eq(items.status, "active"),
            isNull(items.deletedAt),
          ),
        )
        .returning();
      if (!row) {
        return throwRepoInvariant(
          "items",
          "reorder",
          "update returned no rows",
        );
      }
      rows.push(row);
    }
    return rows;
  },

  /** Serializes item create/restore/reorder writes for one event inside the current transaction. */
  lockEventItems: async (eventId: string): Promise<void> => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 2::bigint))`,
    );
  },
});

const nextSortOrderForEvent = (
  db: DbClient,
  eventId: string,
): Promise<number> =>
  db
    .select({ value: items.sortOrder })
    .from(items)
    .where(
      and(
        eq(items.eventId, eventId),
        eq(items.status, "active"),
        isNull(items.deletedAt),
      ),
    )
    .orderBy(desc(items.sortOrder))
    .limit(1)
    .then(([row]) => (row ? row.value + 1 : 0));

const assertExactReorderSet = (
  submittedIds: readonly string[],
  currentIds: readonly string[],
): void => {
  const submittedSet = new Set(submittedIds);
  if (
    submittedSet.size !== submittedIds.length ||
    submittedIds.length !== currentIds.length
  ) {
    throw new Error("items.reorder: orderedIds must match active item ids");
  }
  const currentSet = new Set(currentIds);
  for (const id of submittedIds) {
    if (!currentSet.has(id)) {
      throw new Error("items.reorder: orderedIds contains an invalid item id");
    }
  }
};
