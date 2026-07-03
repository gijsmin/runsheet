import type {
  PartnerContactStatus as GraphQLPartnerContactStatus,
  PartnerStatus as GraphQLPartnerStatus,
  PartnerType as GraphQLPartnerType,
} from "@generated/resolvers";
import type {
  PartnerContactStatus,
  PartnerStatus,
  PartnerType,
} from "@runsheet/database";
import { fromGqlEnum, toGqlEnum } from "@/core/graphql/enum-case";

export const toGqlPartnerType = (type: PartnerType): GraphQLPartnerType =>
  toGqlEnum(type);

export const fromGqlPartnerType = (type: GraphQLPartnerType): PartnerType =>
  fromGqlEnum(type);

export const toGqlPartnerStatus = (
  status: PartnerStatus,
): GraphQLPartnerStatus => toGqlEnum(status);

export const fromGqlPartnerStatus = (
  status: GraphQLPartnerStatus,
): PartnerStatus => fromGqlEnum(status);

export const toGqlPartnerContactStatus = (
  status: PartnerContactStatus,
): GraphQLPartnerContactStatus => toGqlEnum(status);
