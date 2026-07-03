import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

const UpdateWorkspaceMemberRoleMutationDocument = graphql(
  `
    mutation UpdateWorkspaceMemberRole($memberId: ID!, $roleId: ID!) {
      updateWorkspaceMemberRole(memberId: $memberId, roleId: $roleId) {
        ...MemberDetail
      }
    }
  `,
  [MemberDetailFragment],
);

export const UpdateWorkspaceMemberRoleMutation = graphql.persisted<
  typeof UpdateWorkspaceMemberRoleMutationDocument
>("UpdateWorkspaceMemberRole", UpdateWorkspaceMemberRoleMutationDocument);
