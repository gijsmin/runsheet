import type { Role } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps, RoleAssignedCountKey } from "./types";
import { mapById } from "./utils";

export const createRoleByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Role | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.roles.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

export const createRoleAssignedCountLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<RoleAssignedCountKey, number> =>
  new DataLoader(
    async (keys) => {
      const requested = [...keys];
      const workspaceKeys = requested.filter(
        (key) => key.scope === "WORKSPACE",
      );
      const eventKeys = requested.filter((key) => key.scope === "EVENT");

      const [memberCounts, invitationCounts, eventCounts] = await Promise.all([
        deps.repos.workspaceMemberships.countByWorkspaceAndRoleKeys({
          keys: workspaceKeys,
        }),
        deps.repos.workspaceInvitations.countOpenByWorkspaceAndRoleKeys({
          keys: workspaceKeys,
        }),
        deps.repos.eventMemberships.countByWorkspaceAndRoleKeys({
          keys: eventKeys,
        }),
      ]);

      return requested.map((key) => {
        // The repository count maps are keyed by `workspaceId:roleId` (no
        // scope). The scope-qualified key is only used for the DataLoader
        // cache below, so look up counts with the scope-less key here.
        const countKey = `${key.workspaceId}:${key.roleId}`;
        if (key.scope === "EVENT") return eventCounts.get(countKey) ?? 0;
        return (
          (memberCounts.get(countKey) ?? 0) +
          (invitationCounts.get(countKey) ?? 0)
        );
      });
    },
    {
      cacheKeyFn: (key) => `${key.workspaceId}:${key.roleId}:${key.scope}`,
    },
  );
