import type {
  CustomFieldStatus as GraphQLCustomFieldStatus,
  CustomFieldType as GraphQLCustomFieldType,
  GuestlistStatus as GraphQLGuestlistStatus,
} from "@generated/resolvers";
import type {
  CustomFieldStatus,
  CustomFieldType,
  GuestlistStatus,
} from "@runsheet/database";
import { fromGqlEnum, toGqlEnum } from "@/core/graphql/enum-case";

export const toGqlGuestlistStatus = (
  status: GuestlistStatus,
): GraphQLGuestlistStatus => toGqlEnum(status);

export const fromGqlGuestlistStatus = (
  status: GraphQLGuestlistStatus,
): GuestlistStatus => fromGqlEnum(status);

export const toGqlCustomFieldStatus = (
  status: CustomFieldStatus,
): GraphQLCustomFieldStatus => toGqlEnum(status);

export const fromGqlCustomFieldStatus = (
  status: GraphQLCustomFieldStatus,
): CustomFieldStatus => fromGqlEnum(status);

export const toGqlCustomFieldType = (
  type: CustomFieldType,
): GraphQLCustomFieldType => toGqlEnum(type);
