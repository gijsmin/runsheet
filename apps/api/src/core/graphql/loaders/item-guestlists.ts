import type { Guestlist } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createJoinTableLoader } from "./utils";

export const createItemGuestlistsByItemIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Guestlist[]> =>
  createJoinTableLoader({
    listLinks: (itemIds) =>
      deps.repos.itemGuestlists.listByItemIds({ itemIds }),
    loadChildren: (ids) => deps.repos.guestlists.findByIds({ ids }),
    parentIdOf: (link) => link.itemId,
    childIdOf: (link) => link.guestlistId,
  });
