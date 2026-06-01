import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

export const UpdateWorkspaceMemberRoleMutation = graphql(
  `
    mutation UpdateWorkspaceMemberRole($memberId: ID!, $roleId: ID!) {
      updateWorkspaceMemberRole(memberId: $memberId, roleId: $roleId) {
        ...MemberDetail
      }
    }
  `,
  [MemberDetailFragment],
);
