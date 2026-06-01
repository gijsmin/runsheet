import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

export const RemoveWorkspaceMemberMutation = graphql(
  `
    mutation RemoveWorkspaceMember($memberId: ID!) {
      removeWorkspaceMember(memberId: $memberId) {
        ...MemberDetail
      }
    }
  `,
  [MemberDetailFragment],
);
