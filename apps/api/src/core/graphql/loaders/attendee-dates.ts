import type { EventDate } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

/** Stable event-date order `(starts_at, name, id)` for the per-attendee dates field. */
const compareEventDates = (a: EventDate, b: EventDate): number => {
  const byStart = a.startsAt.getTime() - b.startsAt.getTime();
  if (byStart !== 0) return byStart;
  const aName = a.name ?? "";
  const bName = b.name ?? "";
  if (aName !== bName) return aName < bName ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
};

export const createEventDatesByAttendeeIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const links = await deps.repos.attendeeDates.listByAttendeeIds({
      attendeeIds: keys,
    });
    const dateIds = [...new Set(links.map((link) => link.eventDateId))];
    const dates = await deps.repos.eventDates.findByIds({ ids: dateIds });
    const datesById = mapById(dates);
    const groupedLinks = groupBy(links, (link) => link.attendeeId);
    return keys.map((id) =>
      (groupedLinks.get(id) ?? [])
        .map((link) => datesById.get(link.eventDateId))
        .filter((date): date is EventDate => date !== undefined)
        .sort(compareEventDates),
    );
  });
