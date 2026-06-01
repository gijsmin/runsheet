import type { EventDate } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

export const createItemDatesByItemIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const links = await deps.repos.itemDates.listByItemIds({ itemIds: keys });
    const dateIds = [...new Set(links.map((link) => link.eventDateId))];
    const dates = await deps.repos.eventDates.findByIds({ ids: dateIds });
    const datesById = mapById(dates);
    const groupedLinks = groupBy(links, (link) => link.itemId);
    return keys.map((id) =>
      (groupedLinks.get(id) ?? [])
        .map((link) => datesById.get(link.eventDateId))
        .filter((date): date is EventDate => date !== undefined),
    );
  });
