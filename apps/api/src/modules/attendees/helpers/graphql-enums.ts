import type {
  AssignedItemIssueSource as GraphQLAssignedItemIssueSource,
  AssignedItemStatus as GraphQLAssignedItemStatus,
  AttendeeSource as GraphQLAttendeeSource,
  AttendeeStatus as GraphQLAttendeeStatus,
} from "@generated/resolvers";
import type {
  AssignedItemStatus,
  AttendeeSource,
  AttendeeStatus,
  IssueSource,
} from "@runsheet/database";
import { fromGqlEnum, toGqlEnum } from "@/core/graphql/enum-case";

export const toGqlAttendeeStatus = (
  status: AttendeeStatus,
): GraphQLAttendeeStatus => toGqlEnum(status);

export const fromGqlAttendeeStatus = (
  status: GraphQLAttendeeStatus,
): AttendeeStatus => fromGqlEnum(status);

export const toGqlAttendeeSource = (
  source: AttendeeSource,
): GraphQLAttendeeSource => toGqlEnum(source);

export const toGqlAssignedItemStatus = (
  status: AssignedItemStatus,
): GraphQLAssignedItemStatus => toGqlEnum(status);

export const toGqlIssueSource = (
  source: IssueSource,
): GraphQLAssignedItemIssueSource => toGqlEnum(source);
