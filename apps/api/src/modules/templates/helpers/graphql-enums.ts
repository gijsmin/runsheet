import type {
  AssignmentMode as GraphQLAssignmentMode,
  TemplateStatus as GraphQLTemplateStatus,
  TemplateType as GraphQLTemplateType,
} from "@generated/resolvers";
import type {
  AssignmentMode,
  TemplateStatus,
  TemplateType,
} from "@runsheet/database";

export const toGqlTemplateType = (type: TemplateType): GraphQLTemplateType => {
  switch (type) {
    case "briefing_page":
      return "BRIEFING_PAGE";
    case "order_page":
      return "ORDER_PAGE";
    case "attendee_email":
      return "ATTENDEE_EMAIL";
    case "order_email":
      return "ORDER_EMAIL";
  }
};

export const fromGqlTemplateType = (
  type: GraphQLTemplateType,
): TemplateType => {
  switch (type) {
    case "BRIEFING_PAGE":
      return "briefing_page";
    case "ORDER_PAGE":
      return "order_page";
    case "ATTENDEE_EMAIL":
      return "attendee_email";
    case "ORDER_EMAIL":
      return "order_email";
  }
};

export const toGqlTemplateStatus = (
  status: TemplateStatus,
): GraphQLTemplateStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "archived":
      return "ARCHIVED";
  }
};

export const fromGqlTemplateStatus = (
  status: GraphQLTemplateStatus,
): TemplateStatus => {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "ARCHIVED":
      return "archived";
  }
};

export const toGqlAssignmentMode = (
  mode: AssignmentMode,
): GraphQLAssignmentMode => {
  switch (mode) {
    case "use_template":
      return "USE_TEMPLATE";
    case "disabled":
      return "DISABLED";
  }
};
