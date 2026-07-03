import type {
  ItemAppliesToMode as GraphQLItemAppliesToMode,
  ItemAssignmentScope as GraphQLItemAssignmentScope,
  ItemCategory as GraphQLItemCategory,
  ItemQuantityLimitMode as GraphQLItemQuantityLimitMode,
  ItemStatus as GraphQLItemStatus,
} from "@generated/resolvers";
import type {
  ItemAppliesToMode,
  ItemAssignmentScope,
  ItemCategory,
  ItemQuantityLimitMode,
  ItemStatus,
} from "@runsheet/database";
import { fromGqlEnum, toGqlEnum } from "@/core/graphql/enum-case";

export const toGqlItemCategory = (
  category: ItemCategory,
): GraphQLItemCategory => toGqlEnum(category);

export const toGqlItemAssignmentScope = (
  scope: ItemAssignmentScope,
): GraphQLItemAssignmentScope => toGqlEnum(scope);

export const toGqlItemAppliesToMode = (
  mode: ItemAppliesToMode,
): GraphQLItemAppliesToMode => toGqlEnum(mode);

export const toGqlItemQuantityLimitMode = (
  mode: ItemQuantityLimitMode,
): GraphQLItemQuantityLimitMode => toGqlEnum(mode);

export const toGqlItemStatus = (status: ItemStatus): GraphQLItemStatus =>
  toGqlEnum(status);

export const fromGqlItemStatus = (status: GraphQLItemStatus): ItemStatus =>
  fromGqlEnum(status);
