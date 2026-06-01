import { type ReactNode, useMemo } from "react";
import { canInviteWorkspaceMembers } from "@/lib/permissions";
import { useWorkspaceRoleOptions } from "@/modules/workspaces/access/api/use-workspace-role-options";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { InvitationDrawerFrame } from "@/modules/workspaces/invitations/components/invitation-detail-drawer";
import { useWorkspaceMembers } from "@/modules/workspaces/members/api/use-workspace-members";
import { MemberDrawerFrame } from "@/modules/workspaces/members/components/member-detail-drawer";
import { MembersListView } from "@/modules/workspaces/members/components/members-list-view";
import {
  filterMemberListRows,
  sortMemberListRows,
} from "@/modules/workspaces/members/lib/member-list-filtering";
import { toMemberListRows } from "@/modules/workspaces/members/lib/member-row-model";
import type { MembersListSearch } from "@/modules/workspaces/members/lib/members-list-search";
import type { MembersDrawerRoute } from "@/modules/workspaces/members/lib/parse-member-route";

type MemberDrawerProps = {
  drawerRoute: MembersDrawerRoute;
  onClose: () => void;
  onInvitationReplaced: (
    invitationId: string,
    tab: "details" | "activity",
  ) => void;
};

type MembersListPageProps = {
  workspace: ActiveWorkspace;
  viewerId: string;
  search: MembersListSearch;
  selectedRowId: string | null;
  onSearchChange: (search: MembersListSearch) => void;
  drawer: MemberDrawerProps;
};

/** Settings → Members container: GraphQL hooks + state; delegates rendering to MembersListView. Resolves the detail pane's member/invitation data so leaf tabs receive explicit props. */
export const MembersListPage = ({
  workspace,
  viewerId,
  search,
  selectedRowId,
  onSearchChange,
  drawer,
}: MembersListPageProps) => {
  const membersQuery = useWorkspaceMembers(workspace.id);
  const rolesQuery = useWorkspaceRoleOptions(workspace.id);
  const refetchAll = () => {
    membersQuery.refetch();
    rolesQuery.refetch();
  };
  const allRows = useMemo(
    () => toMemberListRows(membersQuery.members, membersQuery.invitations),
    [membersQuery.invitations, membersQuery.members],
  );
  const rows = useMemo(
    () => sortMemberListRows(filterMemberListRows(allRows, search), search),
    [allRows, search],
  );
  const isFiltered =
    search.search.length > 0 ||
    search.roleId !== "all" ||
    search.status !== "all" ||
    search.eventAccess !== "all";
  const canInvite = canInviteWorkspaceMembers(workspace.permissions);
  const activeOwnerCount = useMemo(
    () =>
      membersQuery.members.filter(
        (candidate) =>
          candidate.role.key === "owner" && candidate.status !== "REMOVED",
      ).length,
    [membersQuery.members],
  );

  const detailPane = renderMemberDetail({
    drawer,
    workspace,
    viewerId,
    members: membersQuery.members,
    invitations: membersQuery.invitations,
    activeOwnerCount,
    onRefetch: refetchAll,
  });
  const detailActive = drawer.drawerRoute.kind !== "list";

  return (
    <MembersListView
      workspace={workspace}
      viewerId={viewerId}
      rows={rows}
      totalRowCount={allRows.length}
      isInitialLoading={membersQuery.fetching && allRows.length === 0}
      error={membersQuery.error}
      search={search}
      selectedRowId={selectedRowId}
      isFiltered={isFiltered}
      canInvite={canInvite}
      roles={rolesQuery.roles}
      detailPane={detailPane}
      detailActive={detailActive}
      onSearchChange={onSearchChange}
      onRefetch={refetchAll}
      onInviteSuccess={refetchAll}
    />
  );
};

const renderMemberDetail = ({
  drawer,
  workspace,
  viewerId,
  members,
  invitations,
  activeOwnerCount,
  onRefetch,
}: {
  drawer: MemberDrawerProps;
  workspace: ActiveWorkspace;
  viewerId: string;
  members: ReturnType<typeof useWorkspaceMembers>["members"];
  invitations: ReturnType<typeof useWorkspaceMembers>["invitations"];
  activeOwnerCount: number;
  onRefetch: () => void;
}): ReactNode => {
  const { drawerRoute } = drawer;
  if (drawerRoute.kind === "list") return null;
  if (drawerRoute.kind === "member") {
    const member =
      members.find(
        (candidate) => candidate.id === drawerRoute.workspaceMembershipId,
      ) ?? null;
    return (
      <MemberDrawerFrame
        workspace={workspace}
        workspaceMembershipId={drawerRoute.workspaceMembershipId}
        viewerId={viewerId}
        activeTab={drawerRoute.tab}
        onClose={drawer.onClose}
        member={member}
        members={members}
        invitations={invitations}
        activeOwnerCount={activeOwnerCount}
        onRefetch={onRefetch}
      />
    );
  }
  return (
    <InvitationDrawerFrame
      workspace={workspace}
      invitationId={drawerRoute.invitationId}
      activeTab={drawerRoute.tab}
      onClose={drawer.onClose}
      onInvitationReplaced={(nextInvitationId) => {
        drawer.onInvitationReplaced(nextInvitationId, drawerRoute.tab);
      }}
      invitations={invitations}
      onRefetch={onRefetch}
    />
  );
};
