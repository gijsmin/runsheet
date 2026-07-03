import type { Template, TemplateListRow } from "@runsheet/database";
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

// Returns narrow list rows (no `content`/`styleConfiguration`); the
// `Template.content`/`styleConfiguration` field resolvers hydrate those lazily
// through `templateById` when a query selects them.
export const createTemplatesByEventIdLoader = (
  deps: CreateDataLoadersDeps,
): DataLoader<string, TemplateListRow[]> =>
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
