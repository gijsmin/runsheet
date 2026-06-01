import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@runsheet/ui/components/ui/empty";
import { DataTable } from "@runsheet/ui/data-table";
import { UserPlusIcon, UsersIcon } from "lucide-react";
import { useCallback, useState } from "react";
import {
  canManageEventMembers,
  canUpdateWorkspaceMembers,
} from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useRoleAssignedEventMemberships } from "@/modules/workspaces/roles/api/use-role-assigned-event-memberships";
import { useRoleAssignedInvitations } from "@/modules/workspaces/roles/api/use-role-assigned-invitations";
import { useRoleAssignedMembers } from "@/modules/workspaces/roles/api/use-role-assigned-members";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { RoleAssignUserDialog } from "@/modules/workspaces/roles/components/role-assign-user-dialog";
import {
  AssignedEventMembershipRow,
  AssignedInvitationRow,
  AssignedMemberRow,
} from "@/modules/workspaces/roles/components/role-detail-assignment-rows";

type Role = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

/** Assigned-users tab: members, pending invitations, or event memberships + an assign dialog. */
export const RoleDetailAssignedUsersTab = ({
  workspace,
  role,
  onRoleAssignmentsChanged,
}: {
  workspace: ActiveWorkspace;
  role: Role;
  onRoleAssignmentsChanged: () => void;
}) => {
  const t = useTranslation();
  const [assignOpen, setAssignOpen] = useState(false);
  const members = useRoleAssignedMembers(
    workspace.id,
    role.scope === "WORKSPACE" ? role.id : null,
  );
  const invitations = useRoleAssignedInvitations(
    workspace.id,
    role.scope === "WORKSPACE" ? role.id : null,
  );
  const eventMemberships = useRoleAssignedEventMemberships(
    workspace.id,
    role.scope === "EVENT" ? role.id : null,
  );
  const canAssign =
    !role.isDeleted &&
    !role.isSystem &&
    (role.scope === "WORKSPACE"
      ? canUpdateWorkspaceMembers(workspace.permissions)
      : canManageEventMembers(workspace.permissions));
  const hasRows =
    role.scope === "WORKSPACE"
      ? members.edges.length > 0 || invitations.edges.length > 0
      : eventMemberships.edges.length > 0;
  const refetchAssignments = useCallback(async () => {
    if (role.scope === "WORKSPACE") {
      await Promise.all([members.refetch(), invitations.refetch()]);
    } else {
      await eventMemberships.refetch();
    }
    onRoleAssignmentsChanged();
  }, [
    eventMemberships.refetch,
    invitations.refetch,
    members.refetch,
    onRoleAssignmentsChanged,
    role.scope,
  ]);

  return (
    <WorkspacePaneBody className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">
          {t("roles.assignedUsers.title", {
            count:
              role.scope === "WORKSPACE"
                ? members.totalCount + invitations.totalCount
                : eventMemberships.totalCount,
          })}
        </h2>
        {canAssign ? (
          <Button type="button" size="sm" onClick={() => setAssignOpen(true)}>
            <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("roles.assignedUsers.assign")}
          </Button>
        ) : null}
      </div>
      {!hasRows &&
      !members.fetching &&
      !invitations.fetching &&
      !eventMemberships.fetching ? (
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              <h3 className="font-semibold text-base">
                {t("roles.assignedUsers.empty")}
              </h3>
            </EmptyTitle>
            <EmptyDescription>
              {t("roles.assignedUsers.emptyDescription")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
      {role.scope === "WORKSPACE" ? (
        <>
          {members.edges.length > 0 ? (
            <div className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border-1">
              {members.edges.map((edge) => (
                <AssignedMemberRow
                  key={edge.node.id}
                  workspaceSlug={workspace.slug}
                  member={edge.node}
                />
              ))}
            </div>
          ) : null}
          {invitations.edges.length > 0 ? (
            <section className="grid gap-2">
              <h3 className="text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">
                {t("roles.assignedUsers.pendingInvitations")}
              </h3>
              <div className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border-1">
                {invitations.edges.map((edge) => (
                  <AssignedInvitationRow
                    key={edge.node.id}
                    workspaceSlug={workspace.slug}
                    invitation={edge.node}
                  />
                ))}
              </div>
            </section>
          ) : null}
          <DataTable.LoadMore
            hasMore={
              members.pageInfo.hasNextPage || invitations.pageInfo.hasNextPage
            }
            isLoading={members.loadingMore || invitations.loadingMore}
            label={t("roles.assignedUsers.loadMore")}
            onLoadMore={async () => {
              if (members.pageInfo.hasNextPage) await members.loadMore();
              if (invitations.pageInfo.hasNextPage)
                await invitations.loadMore();
            }}
          />
        </>
      ) : (
        <>
          {eventMemberships.edges.length > 0 ? (
            <div className="divide-y divide-border-1 overflow-hidden rounded-lg border border-border-1">
              {eventMemberships.edges.map((edge) => (
                <AssignedEventMembershipRow
                  key={edge.node.id}
                  workspaceSlug={workspace.slug}
                  membership={edge.node}
                />
              ))}
            </div>
          ) : null}
          <DataTable.LoadMore
            hasMore={eventMemberships.pageInfo.hasNextPage}
            isLoading={eventMemberships.loadingMore}
            label={t("roles.assignedUsers.loadMore")}
            onLoadMore={eventMemberships.loadMore}
          />
        </>
      )}
      <RoleAssignUserDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        workspace={workspace}
        role={role}
        onAssigned={refetchAssignments}
      />
    </WorkspacePaneBody>
  );
};
