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
import { fromGqlEnum, toGqlEnum } from "@/core/graphql/enum-case";

export const toGqlTemplateType = (type: TemplateType): GraphQLTemplateType =>
  toGqlEnum(type);

export const fromGqlTemplateType = (type: GraphQLTemplateType): TemplateType =>
  fromGqlEnum(type);

export const toGqlTemplateStatus = (
  status: TemplateStatus,
): GraphQLTemplateStatus => toGqlEnum(status);

export const fromGqlTemplateStatus = (
  status: GraphQLTemplateStatus,
): TemplateStatus => fromGqlEnum(status);

export const toGqlAssignmentMode = (
  mode: AssignmentMode,
): GraphQLAssignmentMode => toGqlEnum(mode);
