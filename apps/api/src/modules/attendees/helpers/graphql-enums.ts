import type {
  AssignedItemStatus as GraphQLAssignedItemStatus,
  AttendeeSource as GraphQLAttendeeSource,
  AttendeeStatus as GraphQLAttendeeStatus,
} from "@generated/resolvers";
import type {
  AssignedItemStatus,
  AttendeeSource,
  AttendeeStatus,
} from "@runsheet/database";

export const toGqlAttendeeStatus = (
  status: AttendeeStatus,
): GraphQLAttendeeStatus => {
  switch (status) {
    case "pending":
      return "PENDING";
    case "approved":
      return "APPROVED";
    case "declined":
      return "DECLINED";
  }
};

export const fromGqlAttendeeStatus = (
  status: GraphQLAttendeeStatus,
): AttendeeStatus => {
  switch (status) {
    case "PENDING":
      return "pending";
    case "APPROVED":
      return "approved";
    case "DECLINED":
      return "declined";
  }
};

export const toGqlAttendeeSource = (
  source: AttendeeSource,
): GraphQLAttendeeSource => {
  switch (source) {
    case "internal":
      return "INTERNAL";
    case "order_portal":
      return "ORDER_PORTAL";
  }
};

export const toGqlAssignedItemStatus = (
  status: AssignedItemStatus,
): GraphQLAssignedItemStatus => {
  switch (status) {
    case "pending":
      return "PENDING";
    case "approved":
      return "APPROVED";
    case "declined":
      return "DECLINED";
    case "revoked":
      return "REVOKED";
  }
};
