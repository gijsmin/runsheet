import type { Event, EventDate } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

export const createEventByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Event | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.events.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

export const createEventDateByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.eventDates.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

export const createEventDatesByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, EventDate[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.eventDates.listForEvents({ eventIds: keys });
    const grouped = groupBy(rows, (row) => row.eventId);
    return keys.map((id) => grouped.get(id) ?? []);
  });
