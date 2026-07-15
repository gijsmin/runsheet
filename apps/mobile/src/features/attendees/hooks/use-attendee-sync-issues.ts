import { and, asc, eq, inArray } from "drizzle-orm";
import { outboxOperations } from "@/db/schema";
import { useLocalQuery } from "@/db/use-local-query";
import {
  type SyncConflictRow,
  unresolvedConflictForEntity,
} from "@/sync/conflict-repository";
import type { OutboxRow } from "@/sync/outbox-types";
import type { OutboxActionScope } from "@/sync/use-after-outbox-change";

export type AttendeeSyncIssues = {
  failedOperations: readonly OutboxRow[];
  conflict: SyncConflictRow | null;
};

/** Terminal sync problems for one attendee: failed operations + open conflict. */
export const useAttendeeSyncIssues = (
  localId: string,
  scope: OutboxActionScope | null,
): AttendeeSyncIssues => {
  const scopeKey = scope
    ? `${scope.accountId}:${scope.workspaceId}:${scope.eventId}`
    : null;
  const query = useLocalQuery(
    (db) => {
      if (!scope) return { scopeKey, failedOperations: [], conflict: null };
      const conflict = unresolvedConflictForEntity(db, localId);
      return {
        scopeKey,
        failedOperations: db
          .select()
          .from(outboxOperations)
          .where(
            and(
              eq(outboxOperations.entityLocalId, localId),
              eq(outboxOperations.accountId, scope.accountId),
              eq(outboxOperations.workspaceId, scope.workspaceId),
              eq(outboxOperations.eventId, scope.eventId),
              inArray(outboxOperations.status, ["failed", "needs_review"]),
            ),
          )
          .orderBy(asc(outboxOperations.id))
          .all(),
        conflict:
          conflict?.accountId === scope.accountId &&
          conflict.workspaceId === scope.workspaceId &&
          conflict.eventId === scope.eventId
            ? conflict
            : null,
      };
    },
    [localId, scopeKey],
    scope ? [`attendees:${scope.eventId}`, "outbox"] : ["outbox"],
  );
  const current = query.data?.scopeKey === scopeKey ? query.data : undefined;

  return {
    failedOperations: current?.failedOperations ?? [],
    conflict: current?.conflict ?? null,
  };
};
