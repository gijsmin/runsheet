import { useMemo } from "react";
import { useQuery } from "urql";
import type { InvitationRowFragment } from "@/graphql/fragments/invitation-row";
import type { MemberDetailFragment } from "@/graphql/fragments/member-detail";
import { WorkspaceMembersQuery } from "@/graphql/queries/workspace-members";
import type { FragmentOf } from "@/lib/graphql";
import { isOpenPendingInvitation } from "@/modules/workspaces/members/lib/member-list-filtering";

export type WorkspaceMemberDetail = FragmentOf<typeof MemberDetailFragment>;
export type WorkspaceInvitationRow = FragmentOf<typeof InvitationRowFragment>;
type WorkspaceMemberStatusFilter = "ACTIVE" | "REMOVED";

export type UseWorkspaceMembersOptions = {
  includeAcceptedInvitations?: boolean | undefined;
  includeRevokedInvitations?: boolean | undefined;
  memberStatuses?: readonly WorkspaceMemberStatusFilter[] | undefined;
  openInvitationsOnly?: boolean | undefined;
};

/** Loads the active members and pending invitations needed by the members surface. */
export const useWorkspaceMembers = (
  workspaceId: string | null,
  now?: Date,
  options: UseWorkspaceMembersOptions = {},
) => {
  const comparisonDate = useMemo(() => now ?? new Date(), [now]);
  const memberStatuses = [
    ...(options.memberStatuses ?? DEFAULT_MEMBER_STATUSES),
  ];
  const openInvitationsOnly = options.openInvitationsOnly ?? true;
  const [result, reexecuteQuery] = useQuery({
    query: WorkspaceMembersQuery,
    variables: {
      workspaceId: workspaceId ?? "",
      memberStatuses,
      includeAcceptedInvitations: options.includeAcceptedInvitations ?? false,
      includeRevokedInvitations: options.includeRevokedInvitations ?? false,
    },
    pause: !workspaceId,
  });

  const invitations = useMemo(
    () =>
      openInvitationsOnly
        ? (result.data?.workspaceInvitations ?? []).filter((invitation) =>
            isOpenPendingInvitation(invitation, comparisonDate),
          )
        : (result.data?.workspaceInvitations ?? []),
    [comparisonDate, openInvitationsOnly, result.data?.workspaceInvitations],
  );

  return {
    members: result.data?.workspaceMembers ?? [],
    invitations,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};

const DEFAULT_MEMBER_STATUSES: readonly WorkspaceMemberStatusFilter[] = [
  "ACTIVE",
];
