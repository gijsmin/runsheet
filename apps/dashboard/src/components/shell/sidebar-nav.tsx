import { useTranslation } from "@runsheet/i18n";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@runsheet/ui/components/ui/sidebar";
import { Link } from "@tanstack/react-router";
import {
  ActivityIcon,
  CalendarIcon,
  CreditCardIcon,
  type LucideIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  UsersIcon,
} from "lucide-react";
import type { WorkspaceSection } from "@/components/shell/route-shell/types";
import {
  canViewBilling,
  canViewWorkspaceActivity,
  canViewWorkspaceMembers,
  canViewWorkspaceRoles,
  canViewWorkspaceSettings,
} from "@/lib/permissions";
import { DEFAULT_PARTNERS_LIST_SEARCH } from "@/modules/partners/lib/parse-partner-route";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";

type SidebarNavProps = {
  activeSection: WorkspaceSection;
  workspace: ActiveWorkspace;
};

type NavItem = {
  id: Exclude<WorkspaceSection, "unknown">;
  label: string;
  to:
    | "/$workspaceSlug/events"
    | "/$workspaceSlug/activity"
    | "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
    | "/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
    | "/$workspaceSlug/settings"
    | "/$workspaceSlug/settings/billing"
    | "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}";
  icon: LucideIcon;
};

const SETTINGS_SECTIONS = new Set<WorkspaceSection>([
  "settings",
  "billing",
  "roles",
]);

/** Primary workspace navigation for the authenticated dashboard shell. */
export const SidebarNav = ({ activeSection, workspace }: SidebarNavProps) => {
  const t = useTranslation();
  const permissionKeys = workspace.permissions;
  const primaryItems: NavItem[] = [
    {
      id: "events",
      label: t("shell.nav.events"),
      to: "/$workspaceSlug/events",
      icon: CalendarIcon,
    },
    {
      id: "partners",
      label: t("shell.nav.partners"),
      to: "/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
      icon: UsersIcon,
    },
  ];

  const activityItem: NavItem | null = canViewWorkspaceActivity(permissionKeys)
    ? {
        id: "activity",
        label: t("shell.nav.activity"),
        to: "/$workspaceSlug/activity",
        icon: ActivityIcon,
      }
    : null;
  const membersItem: NavItem | null = canViewWorkspaceMembers(permissionKeys)
    ? {
        id: "members",
        label: t("shell.nav.members"),
        to: "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
        icon: UsersIcon,
      }
    : null;
  const settingsItem: NavItem | null = canViewWorkspaceSettings(permissionKeys)
    ? {
        id: "settings",
        label: t("shell.nav.settings"),
        to: "/$workspaceSlug/settings",
        icon: SettingsIcon,
      }
    : null;

  // The "Workspace" sub-item points to the same route as the Settings parent —
  // the parent is the category header and Workspace is the index sub-page.
  const workspaceSub: NavItem | null = settingsItem
    ? {
        id: "settings",
        label: t("workspaceSettings.title"),
        to: "/$workspaceSlug/settings",
        icon: SettingsIcon,
      }
    : null;
  const billingSub: NavItem | null = canViewBilling(permissionKeys)
    ? {
        id: "billing",
        label: t("billing.nav.billingAndPlan"),
        to: "/$workspaceSlug/settings/billing",
        icon: CreditCardIcon,
      }
    : null;
  const rolesSub: NavItem | null = canViewWorkspaceRoles(permissionKeys)
    ? {
        id: "roles",
        label: t("roles.list.title"),
        to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
        icon: SlidersHorizontalIcon,
      }
    : null;

  const flatWorkspaceItems = [activityItem, membersItem].filter(
    (item): item is NavItem => item !== null,
  );
  const settingsInSidebar = settingsItem !== null;
  const showWorkspaceGroup = flatWorkspaceItems.length > 0 || settingsInSidebar;
  const settingsExpanded = SETTINGS_SECTIONS.has(activeSection);
  const settingsSubItems = [workspaceSub, billingSub, rolesSub].filter(
    (item): item is NavItem => item !== null,
  );

  return (
    <>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {primaryItems.map((item) => (
              <ShellNavItem
                key={item.id}
                item={item}
                workspaceSlug={workspace.slug}
                active={activeSection === item.id}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {showWorkspaceGroup ? (
        <SidebarGroup>
          <SidebarGroupLabel>{t("shell.nav.workspaceGroup")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {flatWorkspaceItems.map((item) => (
                <ShellNavItem
                  key={`${item.id}:${item.to}`}
                  item={item}
                  workspaceSlug={workspace.slug}
                  active={activeSection === item.id}
                />
              ))}
              {settingsItem ? (
                <SidebarMenuItem>
                  <ShellNavItem
                    item={settingsItem}
                    workspaceSlug={workspace.slug}
                    active={false}
                    wrapInItem={false}
                  />
                  {settingsExpanded && settingsSubItems.length > 0 ? (
                    <SidebarMenuSub>
                      {settingsSubItems.map((sub) => (
                        <SettingsSubNavItem
                          key={sub.id}
                          item={sub}
                          workspaceSlug={workspace.slug}
                          active={activeSection === sub.id}
                        />
                      ))}
                    </SidebarMenuSub>
                  ) : null}
                </SidebarMenuItem>
              ) : null}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ) : null}
    </>
  );
};

const navLink = ({
  item,
  workspaceSlug,
  active,
}: {
  item: NavItem;
  workspaceSlug: string;
  active: boolean;
}) => {
  if (
    item.to ===
    "/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
  ) {
    return (
      <Link
        to="/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: undefined,
          drawerDetailSegment: undefined,
          drawerTabSegment: undefined,
        }}
        search={DEFAULT_PARTNERS_LIST_SEARCH}
        aria-current={active ? "page" : undefined}
      />
    );
  }
  if (
    item.to ===
    "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
  ) {
    return (
      <Link
        to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: undefined,
          drawerDetailSegment: undefined,
          drawerTabSegment: undefined,
        }}
        search={DEFAULT_MEMBER_LIST_FILTERS}
        aria-current={active ? "page" : undefined}
      />
    );
  }
  if (
    item.to ===
    "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
  ) {
    return (
      <Link
        to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: undefined,
          drawerDetailSegment: undefined,
          drawerTabSegment: undefined,
        }}
        aria-current={active ? "page" : undefined}
      />
    );
  }
  return (
    <Link
      to={item.to}
      params={{ workspaceSlug }}
      aria-current={active ? "page" : undefined}
    />
  );
};

const ShellNavItem = ({
  item,
  workspaceSlug,
  active,
  wrapInItem = true,
}: {
  item: NavItem;
  workspaceSlug: string;
  active: boolean;
  wrapInItem?: boolean;
}) => {
  const link = navLink({ item, workspaceSlug, active });
  const button = (
    <SidebarMenuButton
      size="compact"
      render={link}
      isActive={active}
      className="font-normal data-active:font-medium"
    >
      <item.icon aria-hidden="true" />
      <span>{item.label}</span>
    </SidebarMenuButton>
  );
  if (!wrapInItem) return button;
  return <SidebarMenuItem>{button}</SidebarMenuItem>;
};

const SettingsSubNavItem = ({
  item,
  workspaceSlug,
  active,
}: {
  item: NavItem;
  workspaceSlug: string;
  active: boolean;
}) => {
  const link = navLink({ item, workspaceSlug, active });
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        size="sm"
        render={link}
        isActive={active}
        className="font-normal data-active:font-medium"
      >
        <span>{item.label}</span>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
};
