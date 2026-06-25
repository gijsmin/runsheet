import type { TemplatesFilter } from "@generated/resolvers";
import { fromGqlTemplateStatus, fromGqlTemplateType } from "./graphql-enums";

/** Translates the GraphQL templates filter into a repository filter. */
export const toTemplateRepoFilter = (
  filter: TemplatesFilter | null | undefined,
) => ({
  includeDeleted: false,
  includeArchived: filter?.includeArchived === true,
  ...(filter?.includeArchived ? {} : { status: "active" as const }),
  ...(filter?.status ? { status: fromGqlTemplateStatus(filter.status) } : {}),
  ...(filter?.type ? { type: fromGqlTemplateType(filter.type) } : {}),
});
