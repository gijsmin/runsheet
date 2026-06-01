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

export const toGqlItemCategory = (
  category: ItemCategory,
): GraphQLItemCategory => {
  switch (category) {
    case "access":
      return "ACCESS";
    case "voucher":
      return "VOUCHER";
    case "logistics":
      return "LOGISTICS";
    case "equipment":
      return "EQUIPMENT";
    case "merch":
      return "MERCH";
    case "other":
      return "OTHER";
  }
};

export const toGqlItemAssignmentScope = (
  scope: ItemAssignmentScope,
): GraphQLItemAssignmentScope => {
  switch (scope) {
    case "attendees":
      return "ATTENDEES";
    case "orders":
      return "ORDERS";
    case "attendees_and_orders":
      return "ATTENDEES_AND_ORDERS";
    case "operational":
      return "OPERATIONAL";
  }
};

export const toGqlItemAppliesToMode = (
  mode: ItemAppliesToMode,
): GraphQLItemAppliesToMode => {
  switch (mode) {
    case "specific_dates":
      return "SPECIFIC_DATES";
    case "not_date_specific":
      return "NOT_DATE_SPECIFIC";
  }
};

export const toGqlItemQuantityLimitMode = (
  mode: ItemQuantityLimitMode,
): GraphQLItemQuantityLimitMode => {
  switch (mode) {
    case "unlimited":
      return "UNLIMITED";
    case "total":
      return "TOTAL";
    case "per_date":
      return "PER_DATE";
  }
};

export const toGqlItemStatus = (status: ItemStatus): GraphQLItemStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};

export const fromGqlItemStatus = (status: GraphQLItemStatus): ItemStatus => {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "ARCHIVED":
      return "archived";
  }
};
