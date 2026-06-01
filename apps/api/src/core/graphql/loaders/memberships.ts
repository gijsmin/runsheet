import type { EventMembership, WorkspaceMembership } from "@runsheet/database";
import DataLoader from "dataloader";
import {
  type EventAccessSummary,
  workspaceRoleGrantsAllEvents,
} from "@/modules/workspaces/members/constants";
import type {
  CreateDataLoadersDeps,
  WorkspaceMembershipByUserAndWorkspaceKey,
} from "./types";
import { createNullableByIdLoader, groupBy } from "./utils";

/** Batches active workspace-membership lookups by membership id. */
export const createWorkspaceMembershipByIdActiveLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, WorkspaceMembership | null> =>
  createNullableByIdLoader((ids) =>
    deps.repos.workspaceMemberships.findByIdsActive({ ids }),
  );

export const createWorkspaceMembershipByUserAndWorkspaceLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<
  WorkspaceMembershipByUserAndWorkspaceKey,
  WorkspaceMembership | null
> =>
  new DataLoader(
    async (keys) => {
      const pairs = [...keys];
      const rows =
        await deps.repos.workspaceMemberships.findActiveByUserAndWorkspacePairs(
          { pairs },
        );
      const byKey = new Map(
        rows.map((row) => [`${row.userId}:${row.workspaceId}`, row]),
      );
      return pairs.map(
        (key) => byKey.get(`${key.userId}:${key.workspaceId}`) ?? null,
      );
    },
    { cacheKeyFn: (key) => `${key.userId}:${key.workspaceId}` },
  );

/** Batches derived event-access summaries by active workspace-membership id. */
export const createEventAccessSummaryByMembershipIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventAccessSummary> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.workspaceMemberships.listEventAccessRowsByIds(
      { ids: keys },
    );
    const byMembershipId = new Map(
      rows.map((row) => [row.workspaceMembershipId, row]),
    );

    return keys.map((id) => {
      const row = byMembershipId.get(id);
      if (!row) return { allEvents: false, specificEventCount: 0 };
      return {
        allEvents: workspaceRoleGrantsAllEvents(row.permissions),
        specificEventCount: row.specificEventCount,
      };
    });
  });

/** Batches event-membership rows by active workspace-membership id. */
export const createEventMembershipsByMembershipIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventMembership[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.eventMemberships.listByWorkspaceMembershipIds(
      {
        workspaceMembershipIds: keys,
      },
    );
    const byMembershipId = groupBy(rows, (row) => row.workspaceMembershipId);
    return keys.map((id) => byMembershipId.get(id) ?? []);
  });
