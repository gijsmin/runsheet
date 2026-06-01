import { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import { graphql } from "@/lib/graphql";

export const InviteWorkspaceMemberMutation = graphql(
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
