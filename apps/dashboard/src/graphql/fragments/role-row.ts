import { PermissionFragment } from "@/graphql/fragments/permission";
import { graphql } from "@/lib/graphql";

export const RoleRowFragment = graphql(
  `
    fragment RoleRow on Role {
      id
      scope
      isSystem
      key
      name
      description
      permissions {
        ...PermissionFields
      }
      assignedMemberCount
      isDeleted
      createdAt
      updatedAt
    }
  `,
  [PermissionFragment],
);
