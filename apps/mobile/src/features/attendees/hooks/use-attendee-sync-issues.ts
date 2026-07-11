import { and, asc, eq, inArray } from "drizzle-orm";
import { useLocalQuery } from "@/db/use-local-query";
import { outboxOperations } from "@/db/schema";
import {
  type SyncConflictRow,
  unresolvedConflictForEntity,
} from "@/sync/conflict-repository";
import type { OutboxRow } from "@/sync/outbox-types";

export type AttendeeSyncIssues = {
  failedOperations: readonly OutboxRow[];
  conflict: SyncConflictRow | null;
};

/** Terminal sync problems for one attendee: failed operations + open conflict. */
export const useAttendeeSyncIssues = (
  localId: string,
  eventId: string | null,
): AttendeeSyncIssues => {
  const query = useLocalQuery(
    (db) => ({
      failedOperations: db
        .select()
        .from(outboxOperations)
        .where(
          and(
            eq(outboxOperations.entityLocalId, localId),
            inArray(outboxOperations.status, ["failed", "needs_review"]),
          ),
        )
        .orderBy(asc(outboxOperations.id))
        .all(),
      conflict: unresolvedConflictForEntity(db, localId),
    }),
    [localId],
    eventId ? [`attendees:${eventId}`, "outbox"] : ["outbox"],
  );

  return {
    failedOperations: query.data?.failedOperations ?? [],
    conflict: query.data?.conflict ?? null,
  };
};
