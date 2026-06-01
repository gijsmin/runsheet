import type { User } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { mapById } from "./utils";

/** Batches user lookups by id; missing keys resolve to null. */
export const createUserByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, User | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.users.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });
