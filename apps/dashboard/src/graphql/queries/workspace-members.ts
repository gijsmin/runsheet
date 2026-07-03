import { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { graphql } from "@/lib/graphql";

const WorkspaceMembersQueryDocument = graphql(
  `
    query WorkspaceMembers(
      $workspaceId: ID!
      $memberStatuses: [WorkspaceMembershipStatus!]
      $includeAcceptedInvitations: Boolean = false
      $includeRevokedInvitations: Boolean = false
    ) {
      workspaceMembers(workspaceId: $workspaceId, status: $memberStatuses) {
        ...MemberDetail
      }
      workspaceInvitations(
        workspaceId: $workspaceId
        includeAccepted: $includeAcceptedInvitations
        includeRevoked: $includeRevokedInvitations
      ) {
        ...InvitationRow
      }
    }
  `,
  [InvitationRowFragment, MemberDetailFragment],
);

export const WorkspaceMembersQuery = graphql.persisted<
  typeof WorkspaceMembersQueryDocument
>("WorkspaceMembers", WorkspaceMembersQueryDocument);
