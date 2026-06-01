import { InvitationPreviewFragment } from "@/graphql/fragments/invitation-preview";
import { graphql } from "@/lib/graphql";

export const InvitationByTokenQuery = graphql(
  `query InvitationByToken($token: String!) {
    invitationByToken(token: $token) {
      ...InvitationPreview
    }
  }`,
  [InvitationPreviewFragment],
);
