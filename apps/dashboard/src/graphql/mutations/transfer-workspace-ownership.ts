import { FileFieldsFragment } from "@/graphql/fragments/file";
import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

const TransferWorkspaceOwnershipMutationDocument = graphql(
  `
    mutation TransferWorkspaceOwnership(
      $workspaceId: ID!
      $targetMembershipId: ID!
      $demoteCallerToRoleId: ID!
    ) {
      transferWorkspaceOwnership(
        workspaceId: $workspaceId
        targetMembershipId: $targetMembershipId
        demoteCallerToRoleId: $demoteCallerToRoleId
      ) {
        workspace {
          id
          name
          slug
          permissions
          role {
            id
            name
            scope
            isSystem
            key
          }
          logo {
            ...FileFields
          }
        }
        previousOwner {
          ...MemberDetail
        }
        newOwner {
          ...MemberDetail
        }
      }
    }
  `,
  [FileFieldsFragment, MemberDetailFragment],
);

export const TransferWorkspaceOwnershipMutation = graphql.persisted<
  typeof TransferWorkspaceOwnershipMutationDocument
>("TransferWorkspaceOwnership", TransferWorkspaceOwnershipMutationDocument);
