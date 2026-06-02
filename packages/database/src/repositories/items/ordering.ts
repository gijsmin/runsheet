import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type Item, items } from "../../schema";
import type { DbClient } from "../../types";

/** Repository fragment for item ordering and event-scoped reorder locks. */
export const createItemsOrderingRepository = (db: DbClient) => ({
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

  /** Returns the next append sort order for an event's active, non-deleted item definitions. */
  nextSortOrderForEvent: (eventId: string): Promise<number> =>
    nextSortOrderForEvent(db, eventId),
});

export const nextSortOrderForEvent = (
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
