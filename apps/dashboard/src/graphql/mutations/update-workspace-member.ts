import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

const UpdateWorkspaceMemberMutationDocument = graphql(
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

export const UpdateWorkspaceMemberMutation = graphql.persisted<
  typeof UpdateWorkspaceMemberMutationDocument
>("UpdateWorkspaceMember", UpdateWorkspaceMemberMutationDocument);
