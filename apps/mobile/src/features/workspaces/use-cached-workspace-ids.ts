import { isNotNull } from "drizzle-orm";
import { useLocalQuery } from "@/db/use-local-query";
import { workspaceSyncState } from "@/db/schema";

/**
 * Workspaces with any synced data on this device — the workspace list's
 * "Offline" rows when the device has no connection.
 */
export const useCachedWorkspaceIds = (): ReadonlySet<string> => {
  const query = useLocalQuery(
    (db) =>
      new Set(
        db
          .select({ workspaceId: workspaceSyncState.workspaceId })
          .from(workspaceSyncState)
          .where(isNotNull(workspaceSyncState.lastSyncAt))
          .all()
          .map((row) => row.workspaceId),
      ),
    [],
    [],
  );
  return query.data ?? new Set<string>();
};
