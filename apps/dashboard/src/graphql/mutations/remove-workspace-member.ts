import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

const RemoveWorkspaceMemberMutationDocument = graphql(
  `
    mutation RemoveWorkspaceMember($memberId: ID!) {
      removeWorkspaceMember(memberId: $memberId) {
        ...MemberDetail
      }
    }
  `,
  [MemberDetailFragment],
);

export const RemoveWorkspaceMemberMutation = graphql.persisted<
  typeof RemoveWorkspaceMemberMutationDocument
>("RemoveWorkspaceMember", RemoveWorkspaceMemberMutationDocument);
