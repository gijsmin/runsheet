import DataLoader from "dataloader";
import type {
  CreateDataLoadersDeps,
  EventPermissionsKey,
  WorkspacePermissionsKey,
} from "./types";

/**
 * Per-request loader for `Workspace.permissions`. Batches across all
 * workspaces a viewer queries in a single GraphQL operation so resolving the
 * field on a list (e.g. `myWorkspaces { workspace { permissions } }`)
 * runs one SQL round-trip.
 */
export const createViewerWorkspacePermissionsLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<WorkspacePermissionsKey, ReadonlySet<string>> =>
  new DataLoader(
    async (keys) => {
      const pairs = [...keys];
      const map = await deps.repos.permissions.workspacePermissionsBatch({
        pairs,
      });
      return pairs.map(
        (key) =>
          new Set<string>(map.get(`${key.userId}:${key.workspaceId}`) ?? []),
      );
    },
    { cacheKeyFn: (key) => `${key.userId}:${key.workspaceId}` },
  );

/** Per-request loader for `Event.permissions` (workspace-role ∪ event-membership-role keys). */
export const createViewerEventPermissionsLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<EventPermissionsKey, ReadonlySet<string>> =>
  new DataLoader(
    async (keys) => {
      const pairs = [...keys];
      const map = await deps.repos.permissions.eventPermissionsBatch({
        pairs,
      });
      return pairs.map(
        (key) => new Set<string>(map.get(`${key.userId}:${key.eventId}`) ?? []),
      );
    },
    { cacheKeyFn: (key) => `${key.userId}:${key.eventId}` },
  );
