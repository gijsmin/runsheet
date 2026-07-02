import type { Event, EventDate } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader, createNullableByIdLoader } from "./utils";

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
  createGroupedLoader(
    (eventIds) => deps.repos.eventDates.listForEvents({ eventIds }),
    (row) => row.eventId,
  );
