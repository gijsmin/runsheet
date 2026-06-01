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

export const toGqlGuestlistStatus = (
  status: GuestlistStatus,
): GraphQLGuestlistStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};

export const fromGqlGuestlistStatus = (
  status: GraphQLGuestlistStatus,
): GuestlistStatus => {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "ARCHIVED":
      return "archived";
  }
};

export const toGqlCustomFieldStatus = (
  status: CustomFieldStatus,
): GraphQLCustomFieldStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};

export const fromGqlCustomFieldStatus = (
  status: GraphQLCustomFieldStatus,
): CustomFieldStatus => {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "ARCHIVED":
      return "archived";
  }
};

export const toGqlCustomFieldType = (
  type: CustomFieldType,
): GraphQLCustomFieldType => {
  switch (type) {
    case "text":
      return "TEXT";
    case "long_text":
      return "LONG_TEXT";
    case "email":
      return "EMAIL";
    case "phone":
      return "PHONE";
    case "number":
      return "NUMBER";
    case "date":
      return "DATE";
    case "select":
      return "SELECT";
    case "multi_select":
      return "MULTI_SELECT";
    case "checkbox":
      return "CHECKBOX";
  }
};
