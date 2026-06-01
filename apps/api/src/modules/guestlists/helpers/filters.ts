import type {
  CustomFieldsFilter,
  GuestlistsFilter,
} from "@generated/resolvers";
import {
  fromGqlCustomFieldStatus,
  fromGqlGuestlistStatus,
} from "./graphql-enums";

export const toGuestlistRepoFilter = (
  filter: GuestlistsFilter | null | undefined,
) => ({
  includeDeleted: false,
  ...(filter?.includeArchived ? {} : { status: "active" as const }),
  ...(filter?.status ? { status: fromGqlGuestlistStatus(filter.status) } : {}),
});

export const toCustomFieldRepoFilter = (
  filter: CustomFieldsFilter | null | undefined,
) => ({
  includeDeleted: false,
  ...(filter?.includeArchived ? {} : { status: "active" as const }),
  ...(filter?.status
    ? { status: fromGqlCustomFieldStatus(filter.status) }
    : {}),
});
