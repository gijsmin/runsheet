import { InvitationPreviewFragment } from "@/graphql/fragments/invitation-preview";
import { graphql } from "@/lib/graphql";

const InvitationByTokenQueryDocument = graphql(
  `query InvitationByToken($token: String!) {
    invitationByToken(token: $token) {
      ...InvitationPreview
    }
  }`,
  [InvitationPreviewFragment],
);

export const InvitationByTokenQuery = graphql.persisted<
  typeof InvitationByTokenQueryDocument
>("InvitationByToken", InvitationByTokenQueryDocument);
