import type { Template } from "@runsheet/database";
import DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import { createGroupedLoader, createNullableByIdLoader } from "./utils";

export const createTemplateByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Template | null> =>
  createNullableByIdLoader((ids) => deps.repos.templates.findByIds({ ids }));

export const createTemplatesByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, Template[]> =>
  createGroupedLoader(
    (eventIds) => deps.repos.templates.listByEventIds({ eventIds }),
    (row) => row.eventId,
  );

export const createTemplateReferenceCountByIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, number> =>
  new DataLoader(async (ids) => {
    const keys = [...ids];
    const rows = await deps.repos.templates.countReferencingGuestlistsByIds({
      templateIds: keys,
    });
    const counts = new Map(rows.map((row) => [row.templateId, row.count]));
    return keys.map((id) => counts.get(id) ?? 0);
  });
