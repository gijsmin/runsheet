import { WorkspaceMembershipSummaryFragment } from "@/graphql/fragments/workspace-membership-summary";
import { graphql } from "@/lib/graphql";

export const AcceptWorkspaceInvitationMutation = graphql(
  `mutation AcceptWorkspaceInvitation($input: AcceptWorkspaceInvitationInput!) {
    acceptWorkspaceInvitation(input: $input) {
      ...WorkspaceMembershipSummary
    }
  }`,
  [WorkspaceMembershipSummaryFragment],
);
