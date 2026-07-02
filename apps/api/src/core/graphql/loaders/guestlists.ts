import type { CustomField, Guestlist } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader, createNullableByIdLoader } from "./utils";

export const createGuestlistByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Guestlist | null> =>
  createNullableByIdLoader((ids) => deps.repos.guestlists.findByIds({ ids }));

export const createGuestlistsByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Guestlist[]> =>
  createGroupedLoader(
    (eventIds) => deps.repos.guestlists.listByEventIds({ eventIds }),
    (row) => row.eventId,
  );

export const createCustomFieldByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, CustomField | null> =>
  createNullableByIdLoader((ids) => deps.repos.customFields.findByIds({ ids }));

export const createCustomFieldsByGuestlistIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, CustomField[]> =>
  createGroupedLoader(
    (guestlistIds) =>
      deps.repos.customFields.listByGuestlistIds({ guestlistIds }),
    (row) => row.guestlistId,
  );
