import type { Item } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader, createNullableByIdLoader } from "./utils";

export const createItemsByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Item[]> =>
  createGroupedLoader(
    (eventIds) => deps.repos.items.listByEventIds({ eventIds }),
    (row) => row.eventId,
  );

/** Batches item lookups by id; missing keys resolve to null. */
export const createItemByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Item | null> =>
  createNullableByIdLoader((ids) => deps.repos.items.findByIds({ ids }));
