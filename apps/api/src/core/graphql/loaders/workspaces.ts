import type { Workspace } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createNullableByIdLoader } from "./utils";

export const createWorkspaceByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Workspace | null> =>
  createNullableByIdLoader((ids) => deps.repos.workspaces.findByIds({ ids }));
