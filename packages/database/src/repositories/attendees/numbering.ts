import { eq, sql } from "drizzle-orm";
import { attendees } from "../../schema";
import type { DbClient } from "../../types";

/** Repository fragment for event-scoped attendee display-number allocation. */
export const createAttendeesNumberingRepository = (db: DbClient) => ({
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
