import type { File } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { mapById } from "./utils";

/** Batches file lookups by id; missing keys resolve to null. */
export const createFileByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, File | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.files.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });
