import { useTranslation } from "@runsheet/i18n";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import {
  DEFAULT_MEMBER_LIST_FILTERS,
  readMemberListSortDirection,
  readMemberListSortKey,
} from "@/modules/workspaces/members/lib/member-list-filtering";

export const InvitationDrawerTabs = ({
  activeTab,
  invitationId,
  workspaceSlug,
}: {
  activeTab: "details" | "activity";
  invitationId: string;
  workspaceSlug: string;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 gap-5 border-border-1 border-b px-5">
      <DrawerTabLink
        active={activeTab === "details"}
        to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: "invitations",
          drawerDetailSegment: invitationId,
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
      <DrawerTabLink
        active={activeTab === "activity"}
        to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: "invitations",
          drawerDetailSegment: invitationId,
          drawerTabSegment: "activity",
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
    </div>
  );
};
