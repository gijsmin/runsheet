import type { Event, EventDate } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createNullableByIdLoader, groupBy } from "./utils";

export const createEventByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Event | null> =>
  createNullableByIdLoader((ids) => deps.repos.events.findByIds({ ids }));

export const createEventDateByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate | null> =>
  createNullableByIdLoader((ids) => deps.repos.eventDates.findByIds({ ids }));

export const createEventDatesByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.eventDates.listForEvents({ eventIds: keys });
    const grouped = groupBy(rows, (row) => row.eventId);
    return keys.map((id) => grouped.get(id) ?? []);
  });
