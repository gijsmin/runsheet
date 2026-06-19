import { inArray } from "drizzle-orm";
import type { Tx } from "../../index";

// Concrete schema tables (events, attendees, …) satisfy this. Typing the precise
// union buys nothing for a dev-only backdating helper, so we keep it loose.
// biome-ignore lint/suspicious/noExplicitAny: generic timestamp backdating over arbitrary schema tables
type AnyTimestampTable = any;

/**
 * Rewrites `created_at` (and, unless disabled, `updated_at`) on the given rows to
 * `at`. Repositories create rows at DB `now()`; this places them on the seed's
 * simulated timeline. No-op for an empty id list. `attendee_dates` has no
 * `updated_at`, so pass `{ touchUpdatedAt: false }` there.
 */
export const backdate = async (
  db: Tx,
  table: AnyTimestampTable,
  ids: readonly string[],
  at: Date,
  opts: { touchUpdatedAt?: boolean } = {},
): Promise<void> => {
  if (ids.length === 0) return;
  const set =
    opts.touchUpdatedAt === false
      ? { createdAt: at }
      : { createdAt: at, updatedAt: at };
  await db
    .update(table)
    .set(set)
    .where(inArray(table.id, [...ids]));
};
