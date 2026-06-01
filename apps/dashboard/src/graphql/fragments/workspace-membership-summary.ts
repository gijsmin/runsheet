import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const WorkspaceMembershipSummaryFragment = graphql(
  `
    fragment WorkspaceMembershipSummary on WorkspaceMembership {
      id
      status
      joinedAt
      workspace {
        id
        name
        slug
        deactivatedAt
        logo {
          ...FileFields
        }
      }
      role {
        id
        name
        scope
        isSystem
        key
      }
    }
  `,
  [FileFieldsFragment],
);
