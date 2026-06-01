import type { CustomField, Guestlist } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { groupBy, mapById } from "./utils";

export const createGuestlistByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Guestlist | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.guestlists.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

export const createGuestlistsByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Guestlist[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.guestlists.listByEventIds({
      eventIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.eventId);
    return keys.map((id) => grouped.get(id) ?? []);
  });

export const createCustomFieldByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, CustomField | null> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.customFields.findByIds({ ids: keys });
    const byId = mapById(rows);
    return keys.map((id) => byId.get(id) ?? null);
  });

export const createCustomFieldsByGuestlistIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, CustomField[]> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.customFields.listByGuestlistIds({
      guestlistIds: keys,
    });
    const grouped = groupBy(rows, (row) => row.guestlistId);
    return keys.map((id) => grouped.get(id) ?? []);
  });
