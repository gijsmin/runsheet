import { graphql } from "@/lib/graphql";

export const EventRoleOptionsQuery = graphql(`
  query EventRoleOptions($workspaceId: ID!) {
    roles(workspaceId: $workspaceId, scope: EVENT) {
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
