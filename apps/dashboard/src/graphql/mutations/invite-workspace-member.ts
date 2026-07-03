import { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import { graphql } from "@/lib/graphql";

const InviteWorkspaceMemberMutationDocument = graphql(
  `
    mutation InviteWorkspaceMember(
      $workspaceId: ID!
      $input: InviteWorkspaceMemberInput!
    ) {
      inviteWorkspaceMember(workspaceId: $workspaceId, input: $input) {
        emailSent
        invitation {
          ...InvitationRow
        }
      }
    }
  `,
  [InvitationRowFragment],
);

export const InviteWorkspaceMemberMutation = graphql.persisted<
  typeof InviteWorkspaceMemberMutationDocument
>("InviteWorkspaceMember", InviteWorkspaceMemberMutationDocument);
