import type { Workspace } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { mapById } from "./utils";

export const createWorkspaceByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Workspace | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.workspaces.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });
