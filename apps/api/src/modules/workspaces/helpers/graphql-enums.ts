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

/** Maps a lowercase DB role scope to the uppercase GraphQL enum. */
export const toGqlRoleScope = (scope: RoleScope): GraphQLRoleScope => {
  switch (scope) {
    case "workspace":
      return "WORKSPACE";
    case "event":
      return "EVENT";
  }
};

/** Maps a GraphQL role scope to the lowercase DB value. */
export const fromGqlRoleScope = (scope: GraphQLRoleScope): RoleScope => {
  switch (scope) {
    case "WORKSPACE":
      return "workspace";
    case "EVENT":
      return "event";
  }
};

/** Maps a lowercase DB membership status to the uppercase GraphQL enum. */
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

/** Maps a GraphQL workspace-member status to the lowercase DB value. */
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

/** Maps a lowercase DB workspace start-of-week value to the uppercase GraphQL enum. */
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
