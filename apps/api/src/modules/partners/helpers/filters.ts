import type { PartnersFilter } from "@generated/resolvers";
import type { ListPartnersFilter } from "@runsheet/database";
import { fromGqlPartnerStatus, fromGqlPartnerType } from "./graphql-enums";

/**
 * Maps the GraphQL `PartnersFilter` to the repo `ListPartnersFilter`. The repo
 * applies the list defaults (excludes soft-deleted, hides archived unless
 * `status`/`includeArchived` opts in); `search` matches partner name +
 * email_domain only (contact search deferred — Task 01).
 */
export const toPartnersRepoFilter = (
  filter: PartnersFilter | null | undefined,
): ListPartnersFilter => {
  const repoFilter: ListPartnersFilter = {};
  if (filter?.status) repoFilter.status = fromGqlPartnerStatus(filter.status);
  if (filter?.type) repoFilter.type = fromGqlPartnerType(filter.type);
  if (filter?.includeArchived) repoFilter.includeArchived = true;
  const search = filter?.search?.trim();
  if (search) repoFilter.search = search;
  return repoFilter;
};
