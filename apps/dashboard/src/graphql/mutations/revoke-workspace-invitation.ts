import { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import { graphql } from "@/lib/graphql";

const RevokeWorkspaceInvitationMutationDocument = graphql(
  `
    mutation RevokeWorkspaceInvitation($invitationId: ID!) {
      revokeWorkspaceInvitation(invitationId: $invitationId) {
        ...InvitationRow
      }
    }
  `,
  [InvitationRowFragment],
);

export const RevokeWorkspaceInvitationMutation = graphql.persisted<
  typeof RevokeWorkspaceInvitationMutationDocument
>("RevokeWorkspaceInvitation", RevokeWorkspaceInvitationMutationDocument);
