import type { EventDate } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createJoinTableLoader } from "./utils";

export const createItemDatesByItemIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate[]> =>
  createJoinTableLoader({
    listLinks: (itemIds) => deps.repos.itemDates.listByItemIds({ itemIds }),
    loadChildren: (ids) => deps.repos.eventDates.findByIds({ ids }),
    parentIdOf: (link) => link.itemId,
    childIdOf: (link) => link.eventDateId,
  });
