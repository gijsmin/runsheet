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

export const toGqlRoleScope = (scope: RoleScope): GraphQLRoleScope => {
  switch (scope) {
    case "workspace":
      return "WORKSPACE";
    case "event":
      return "EVENT";
  }
};

export const fromGqlRoleScope = (scope: GraphQLRoleScope): RoleScope => {
  switch (scope) {
    case "WORKSPACE":
      return "workspace";
    case "EVENT":
      return "event";
  }
};

export const toGqlWorkspaceMemberStatus = (
  status: WorkspaceMembershipStatus,
): GraphQLWorkspaceMembershipStatus => {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "removed":
      return "REMOVED";
  }
};

export const fromGqlWorkspaceMemberStatus = (
  status: GraphQLWorkspaceMembershipStatus,
): WorkspaceMembershipStatus => {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "REMOVED":
      return "removed";
  }
};

export const toGqlWorkspaceStartOfWeek = (
  value: WorkspaceStartOfWeek,
): GraphQLWorkspaceStartOfWeek => {
  switch (value) {
    case "sunday":
      return "SUNDAY";
    case "monday":
      return "MONDAY";
  }
};
