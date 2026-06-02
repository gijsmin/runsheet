import { and, asc, count, eq, isNull, sql } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import { type Guestlist, guestlists } from "../../schema";
import type { DbClient } from "../../types";

/** Sort-order queries and mutations for event-scoped guestlists. */
export const createGuestlistOrderingRepository = (db: DbClient) => ({
  nextSortOrderForEvent: (eventId: string) =>
    db
      .select({ value: count() })
      .from(guestlists)
      .where(and(eq(guestlists.eventId, eventId), isNull(guestlists.deletedAt)))
      .then(([row]) => Number(row?.value ?? 0)),

  listActiveSiblingsForReorder: (eventId: string) =>
    db
      .select()
      .from(guestlists)
      .where(
        and(
          eq(guestlists.eventId, eventId),
          eq(guestlists.status, "active"),
          isNull(guestlists.deletedAt),
        ),
      )
      .orderBy(
        asc(guestlists.sortOrder),
        asc(guestlists.name),
        asc(guestlists.id),
      ),

  reorder: async (args: {
    eventId: string;
    orderedIds: readonly string[];
    updatedByUserId?: string | null;
  }) => {
    const rows: Guestlist[] = [];
    for (let index = 0; index < args.orderedIds.length; index++) {
      const [row] = await db
        .update(guestlists)
        .set({
          sortOrder: index,
          updatedAt: new Date(),
          ...(args.updatedByUserId !== undefined
            ? { updatedByUserId: args.updatedByUserId }
            : {}),
        })
        .where(
          and(
            eq(guestlists.id, args.orderedIds[index] ?? ""),
            eq(guestlists.eventId, args.eventId),
          ),
        )
        .returning();
      if (!row) {
        return throwRepoInvariant(
          "guestlists",
          "reorder",
          "update returned no rows",
        );
      }
      rows.push(row);
    }
    return rows;
  },

  lockEventGuestlists: async (eventId: string) => {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${eventId}, 0::bigint))`,
    );
  },
});
