import type { ItemDateLimitSummary } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";

export const createItemDateLimitsByItemIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, ItemDateLimitSummary[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const grouped =
      await deps.repos.itemDateLimits.findItemDateLimitsByItemIds(keys);
    return keys.map((id) => grouped.get(id) ?? []);
  });
