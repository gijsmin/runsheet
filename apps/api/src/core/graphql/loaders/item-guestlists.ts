import type { Guestlist } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

export const createItemGuestlistsByItemIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Guestlist[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const links = await deps.repos.itemGuestlists.listByItemIds({
      itemIds: keys,
    });
    const guestlistIds = [...new Set(links.map((link) => link.guestlistId))];
    const guestlists = await deps.repos.guestlists.findByIds({
      ids: guestlistIds,
    });
    const guestlistsById = mapById(guestlists);
    const groupedLinks = groupBy(links, (link) => link.itemId);
    return keys.map((id) =>
      (groupedLinks.get(id) ?? [])
        .map((link) => guestlistsById.get(link.guestlistId))
        .filter((guestlist): guestlist is Guestlist => guestlist !== undefined),
    );
  });
