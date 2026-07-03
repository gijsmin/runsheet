import { WorkspaceMembershipSummaryFragment } from "@/graphql/fragments/workspace-membership-summary";
import { graphql } from "@/lib/graphql";

const AcceptWorkspaceInvitationMutationDocument = graphql(
  `mutation AcceptWorkspaceInvitation($input: AcceptWorkspaceInvitationInput!) {
    acceptWorkspaceInvitation(input: $input) {
      ...WorkspaceMembershipSummary
    }
  }`,
  [WorkspaceMembershipSummaryFragment],
);

export const AcceptWorkspaceInvitationMutation = graphql.persisted<
  typeof AcceptWorkspaceInvitationMutationDocument
>("AcceptWorkspaceInvitation", AcceptWorkspaceInvitationMutationDocument);
