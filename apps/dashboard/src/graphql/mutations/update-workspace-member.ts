import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

export const UpdateWorkspaceMemberMutation = graphql(
  `
    mutation UpdateWorkspaceMember(
      $memberId: ID!
      $input: UpdateWorkspaceMemberInput!
    ) {
      updateWorkspaceMember(memberId: $memberId, input: $input) {
        ...MemberDetail
      }
    }
  `,
  [MemberDetailFragment],
);
