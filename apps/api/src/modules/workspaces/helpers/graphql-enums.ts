import type {
  RoleScope as GraphQLRoleScope,
  WorkspaceMembershipStatus as GraphQLWorkspaceMembershipStatus,
  WorkspaceStartOfWeek as GraphQLWorkspaceStartOfWeek,
} from "@generated/resolvers";
import type {
  RoleScope,
  WorkspaceMembershipStatus,
  WorkspaceStartOfWeek,
} from "@runsheet/database";
import { fromGqlEnum, toGqlEnum } from "@/core/graphql/enum-case";

export const toGqlRoleScope = (scope: RoleScope): GraphQLRoleScope =>
  toGqlEnum(scope);

export const fromGqlRoleScope = (scope: GraphQLRoleScope): RoleScope =>
  fromGqlEnum(scope);

export const toGqlWorkspaceMemberStatus = (
  status: WorkspaceMembershipStatus,
): GraphQLWorkspaceMembershipStatus => toGqlEnum(status);

export const fromGqlWorkspaceMemberStatus = (
  status: GraphQLWorkspaceMembershipStatus,
): WorkspaceMembershipStatus => fromGqlEnum(status);

export const toGqlWorkspaceStartOfWeek = (
  value: WorkspaceStartOfWeek,
): GraphQLWorkspaceStartOfWeek => toGqlEnum(value);
