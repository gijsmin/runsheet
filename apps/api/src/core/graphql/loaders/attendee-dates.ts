import type { EventDate } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createJoinTableLoader } from "./utils";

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
  createJoinTableLoader({
    listLinks: (attendeeIds) =>
      deps.repos.attendeeDates.listByAttendeeIds({ attendeeIds }),
    loadChildren: (ids) => deps.repos.eventDates.findByIds({ ids }),
    parentIdOf: (link) => link.attendeeId,
    childIdOf: (link) => link.eventDateId,
    compare: compareEventDates,
  });
