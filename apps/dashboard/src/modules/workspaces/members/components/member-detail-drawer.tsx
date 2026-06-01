import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import { MemberDrawerHeader } from "@/components/drawer/member-drawer-header";
import { ActiveStatusBadge } from "@/components/drawer/member-drawer-status";
import { formatAbsoluteDate } from "@/lib/format-date";
import { canViewWorkspaceActivity } from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import type {
  WorkspaceInvitationRow,
  WorkspaceMemberDetail,
} from "@/modules/workspaces/members/api/use-workspace-members";
import { MemberActivityTab } from "@/modules/workspaces/members/components/member-activity-tab";
import { MemberDetailsTab } from "@/modules/workspaces/members/components/member-details-tab";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";

export const MemberDrawerFrame = ({
  workspace,
  workspaceMembershipId,
  viewerId,
  activeTab,
  onClose,
  member,
  members,
  invitations,
  activeOwnerCount,
  onRefetch,
}: {
  workspace: ActiveWorkspace;
  workspaceMembershipId: string;
  viewerId: string;
  activeTab: "details" | "activity";
  onClose: () => void;
  member: WorkspaceMemberDetail | null;
  members: readonly WorkspaceMemberDetail[];
  invitations: readonly WorkspaceInvitationRow[];
  activeOwnerCount: number;
  onRefetch: () => void;
}) => {
  const t = useTranslation();
  const name = member ? formatUserName(member.user) : workspaceMembershipId;
  const isSelf = member?.user.id === viewerId;

  return (
    <>
      <MemberDrawerHeader
        title={name}
        suffix={isSelf ? `(${t("members.drawer.self")})` : undefined}
        email={member?.user.email}
        avatarSeed={member?.user.email ?? workspaceMembershipId}
        avatarImageUrl={member?.user.avatar?.url}
        status={<ActiveStatusBadge />}
        meta={
          member
            ? [
                t("members.drawer.joinedMeta", {
                  date: formatAbsoluteDate(member.joinedAt),
                }),
              ]
            : []
        }
        onClose={onClose}
      />
      <div className="flex shrink-0 gap-5 border-border-1 border-b px-5">
        <DrawerTabLink
          active={activeTab === "details"}
          to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
          params={{
            workspaceSlug: workspace.slug,
            drawerSegment: workspaceMembershipId,
            drawerDetailSegment: undefined,
            drawerTabSegment: undefined,
          }}
          search={(current) => ({
            search: current.search ?? DEFAULT_MEMBER_LIST_FILTERS.search,
            roleId: current.roleId ?? DEFAULT_MEMBER_LIST_FILTERS.roleId,
            status: current.status ?? DEFAULT_MEMBER_LIST_FILTERS.status,
            eventAccess:
              current.eventAccess ?? DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
            sort: readMemberListSortKey(current.sort),
            dir: readMemberListSortDirection(current.dir),
          })}
        >
          {t("members.drawer.details")}
        </DrawerTabLink>
        {canViewWorkspaceActivity(workspace.permissions) ? (
          <DrawerTabLink
            active={activeTab === "activity"}
            to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
            params={{
              workspaceSlug: workspace.slug,
              drawerSegment: workspaceMembershipId,
              drawerDetailSegment: "activity",
              drawerTabSegment: undefined,
            }}
            search={(current) => ({
              search: current.search ?? DEFAULT_MEMBER_LIST_FILTERS.search,
              roleId: current.roleId ?? DEFAULT_MEMBER_LIST_FILTERS.roleId,
              status: current.status ?? DEFAULT_MEMBER_LIST_FILTERS.status,
              eventAccess:
                current.eventAccess ?? DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
              sort: readMemberListSortKey(current.sort),
              dir: readMemberListSortDirection(current.dir),
            })}
          >
            {t("members.drawer.activity")}
          </DrawerTabLink>
        ) : null}
      </div>
      <WorkspacePaneBody>
        {member ? (
          activeTab === "activity" ? (
            <MemberActivityTab
              workspace={workspace}
              workspaceMembershipId={workspaceMembershipId}
              members={members}
              invitations={invitations}
            />
          ) : (
            <MemberDetailsTab
              workspace={workspace}
              member={member}
              viewerId={viewerId}
              activeOwnerCount={activeOwnerCount}
              onSuccess={onRefetch}
            />
          )
        ) : (
          <AlertMessage title={t("members.errors.memberNotFound")}>
            {t("members.errors.generic")}
          </AlertMessage>
        )}
      </WorkspacePaneBody>
    </>
  );
};

const readMemberListSortKey = (value: unknown) =>
  value === "member" || value === "role"
    ? value
    : DEFAULT_MEMBER_LIST_FILTERS.sort;

const readMemberListSortDirection = (value: unknown) =>
  value === "asc" || value === "desc" ? value : DEFAULT_MEMBER_LIST_FILTERS.dir;
