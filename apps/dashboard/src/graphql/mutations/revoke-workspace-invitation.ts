import { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import { graphql } from "@/lib/graphql";

export const RevokeWorkspaceInvitationMutation = graphql(
  `
    mutation RevokeWorkspaceInvitation($invitationId: ID!) {
      revokeWorkspaceInvitation(invitationId: $invitationId) {
        ...InvitationRow
      }
    }
  `,
  [InvitationRowFragment],
);
