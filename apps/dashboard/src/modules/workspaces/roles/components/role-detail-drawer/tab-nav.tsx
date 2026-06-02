import { useTranslation } from "@runsheet/i18n";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";

export type RoleDetailTab = "overview" | "permissions" | "assigned-users";

export const RoleDetailTabNav = ({
  workspaceSlug,
  roleId,
  tab,
}: {
  workspaceSlug: string;
  roleId: string;
  tab: RoleDetailTab;
}) => {
  const t = useTranslation();
  return (
    <div className="flex gap-5" role="tablist">
      <DrawerTabLink
        variant="tab"
        active={tab === "overview"}
        to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: roleId,
          drawerDetailSegment: undefined,
          drawerTabSegment: undefined,
        }}
      >
        {t("roles.tabs.overview")}
      </DrawerTabLink>
      <DrawerTabLink
        variant="tab"
        active={tab === "permissions"}
        to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: roleId,
          drawerDetailSegment: "permissions",
          drawerTabSegment: undefined,
        }}
      >
        {t("roles.tabs.permissions")}
      </DrawerTabLink>
      <DrawerTabLink
        variant="tab"
        active={tab === "assigned-users"}
        to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: roleId,
          drawerDetailSegment: "assigned-users",
          drawerTabSegment: undefined,
        }}
      >
        {t("roles.tabs.assignedUsers")}
      </DrawerTabLink>
    </div>
  );
};
