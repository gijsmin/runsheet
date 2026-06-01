import { graphql } from "@/lib/graphql";

export const WorkspaceRoleOptionsQuery = graphql(`
  query WorkspaceRoleOptions($workspaceId: ID!) {
    roles(workspaceId: $workspaceId, scope: WORKSPACE) {
      id
      name
      description
      key
      scope
      isSystem
      isDeleted
      permissions {
        key
      }
    }
  }
`);
