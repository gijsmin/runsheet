import type { ItemsFilter } from "@generated/resolvers";
import { fromGqlItemStatus } from "./graphql-enums";

export const toItemRepoFilter = (filter: ItemsFilter | null | undefined) => ({
  includeDeleted: false,
  includeArchived: filter?.includeArchived === true,
  ...(filter?.includeArchived ? {} : { status: "active" as const }),
  ...(filter?.status ? { status: fromGqlItemStatus(filter.status) } : {}),
});
