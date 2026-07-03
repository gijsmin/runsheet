import type { Template } from "@runsheet/database";
import type DataLoader from "dataloader";
import type { CreateDataLoadersDeps } from "./types";
import {
  createCountByIdLoader,
  createGroupedLoader,
  createNullableByIdLoader,
} from "./utils";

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
  createCountByIdLoader(
    (templateIds) =>
      deps.repos.templates.countReferencingGuestlistsByIds({ templateIds }),
    (row) => row.templateId,
  );
