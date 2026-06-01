import type { Item } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

export const createItemsByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Item[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.items.listByEventIds({ eventIds: keys });
    const grouped = groupBy(rows, (row) => row.eventId);
    return keys.map((id) => grouped.get(id) ?? []);
  });

/** Batches item lookups by id; missing keys resolve to null. */
export const createItemByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Item | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.items.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });
