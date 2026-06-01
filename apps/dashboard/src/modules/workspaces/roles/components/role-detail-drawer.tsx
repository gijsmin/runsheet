import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronLeftIcon,
  CopyIcon,
  KeyIcon,
  LockIcon,
  UsersIcon,
} from "lucide-react";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import {
  canCreateWorkspaceRoles,
  canDeleteWorkspaceRoles,
  canUpdateWorkspaceRolePermissions,
} from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { usePermissionCatalog } from "@/modules/workspaces/roles/api/use-permission-catalog";
import { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { formatDate } from "@/modules/workspaces/roles/lib/role-detail-formatting";
import {
  getEnabledPermissionCount,
  getPermissionCountDenominator,
} from "@/modules/workspaces/roles/lib/role-permission-count";
import { RoleScopeBadge, RoleTypeBadge } from "./role-badges";
import { RoleDeleteAction } from "./role-delete-action";
import { RoleDetailAssignedUsersTab } from "./role-detail-assigned-users-tab";
import { RoleDetailOverviewTab } from "./role-detail-overview-tab";
import { RoleDetailPermissionsTab } from "./role-detail-permissions-tab";

type RoleDetailPaneProps = {
  workspace: ActiveWorkspace;
  roleId: string;
  tab: "overview" | "permissions" | "assigned-users";
  onClose?: (() => void) | undefined;
};

/** Role detail content for the workspace `WorkspaceSide` pane (header + tabs +
 *  scrollable tab body). Mounted/unmounted by `WorkspaceDetailLayout`. */
export const RoleDetailPane = ({
  workspace,
  roleId,
  tab,
  onClose,
}: RoleDetailPaneProps) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const detail = useRoleDetail(workspace.id, roleId);
  const catalog = usePermissionCatalog(workspace.id);
  const role = detail.role;

  const close = () =>
    onClose
      ? onClose()
      : navigate({
          to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
          params: {
            workspaceSlug: workspace.slug,
            drawerSegment: undefined,
            drawerDetailSegment: undefined,
            drawerTabSegment: undefined,
          },
        });

  return (
    <>
      <button
        type="button"
        onClick={() => void close()}
        className="flex h-11 shrink-0 items-center gap-1 border-border-1 border-b px-3 font-medium text-sm text-text-2 transition-colors hover:text-foreground lg:hidden"
      >
        <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
        {t("roles.drawer.back")}
      </button>
      {!role && detail.fetching ? (
        <WorkspacePaneBody className="p-5 text-sm text-text-3">
          {t("roles.list.loading")}
        </WorkspacePaneBody>
      ) : !role ? (
        <WorkspacePaneBody className="p-5">
          <AlertMessage title={t("roles.list.errorTitle")}>
            {t("roles.list.errorDescription")}
          </AlertMessage>
        </WorkspacePaneBody>
      ) : (
        <>
          <div className="shrink-0 border-border-1 border-b px-[22px] py-4">
            <div className="flex min-w-0 items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h2 className="truncate text-field font-semibold tracking-[-0.008em]">
                    {role.name}
                  </h2>
                  <RoleTypeBadge isSystem={role.isSystem} />
                  <RoleScopeBadge scope={role.scope} />
                </div>
                {role.description ? (
                  <p className="mt-1 truncate text-xs text-text-3">
                    {role.description}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xxs text-text-3">
                  <span className="inline-flex items-center gap-1">
                    <UsersIcon
                      className="size-3 text-text-4"
                      aria-hidden="true"
                    />
                    {t("roles.drawer.assignedUsers", {
                      count: role.assignedMemberCount,
                    })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <KeyIcon
                      className="size-3 text-text-4"
                      aria-hidden="true"
                    />
                    {t("roles.drawer.permissions", {
                      enabled: getEnabledPermissionCount(
                        catalog.permissions,
                        role.permissions.map((permission) => permission.key),
                        role.scope,
                      ),
                      total: getPermissionCountDenominator(
                        catalog.permissions,
                        role.scope,
                      ),
                    })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t("roles.drawer.updated", {
                      date: formatDate(role.updatedAt),
                    })}
                  </span>
                  {role.isSystem ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <Badge variant="secondary" className="h-5 rounded-full">
                        {t("roles.drawer.builtIn")}
                      </Badge>
                    </>
                  ) : null}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {canCreateWorkspaceRoles(workspace.permissions) ? (
                  <Button
                    className="h-8 rounded-md px-3 text-xs"
                    nativeButton={false}
                    render={
                      <Link
                        to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
                        params={{
                          workspaceSlug: workspace.slug,
                          drawerSegment: roleId,
                          drawerDetailSegment: "duplicate",
                          drawerTabSegment: undefined,
                        }}
                      />
                    }
                  >
                    <CopyIcon data-icon="inline-start" aria-hidden="true" />
                    {t("roles.drawer.duplicate")}
                  </Button>
                ) : null}
                {!role.isSystem &&
                !role.isDeleted &&
                canDeleteWorkspaceRoles(workspace.permissions) ? (
                  <RoleDeleteAction role={role} workspace={workspace} />
                ) : null}
                <WorkspaceCloseButton
                  onClick={() => void close()}
                  label={t("roles.drawer.close")}
                  className="hidden lg:inline-flex"
                />
              </div>
            </div>
            {role.isSystem ? (
              <div className="mt-4 flex items-start gap-3 rounded-lg border border-border-2 bg-surface-2 p-3 text-xs leading-5 text-text-2">
                <LockIcon
                  className="mt-0.5 size-4 shrink-0 text-text-3"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-foreground">
                    {t("roles.drawer.systemAlertTitle")}.
                  </span>{" "}
                  <span>{t("roles.drawer.systemAlertBody")}</span>
                  {canCreateWorkspaceRoles(workspace.permissions) ? (
                    <Button
                      size="xs"
                      className="mt-2 h-7 rounded-md px-2.5 text-xxs"
                      nativeButton={false}
                      render={
                        <Link
                          to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
                          params={{
                            workspaceSlug: workspace.slug,
                            drawerSegment: roleId,
                            drawerDetailSegment: "duplicate",
                            drawerTabSegment: undefined,
                          }}
                        />
                      }
                    >
                      <CopyIcon data-icon="inline-start" aria-hidden="true" />
                      {t("roles.drawer.duplicate")}
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
          <div className="shrink-0 border-border-1 border-b px-[22px]">
            <RoleTabNav
              workspaceSlug={workspace.slug}
              roleId={roleId}
              tab={tab}
            />
          </div>
          {tab === "permissions" ? (
            <RoleDetailPermissionsTab
              workspaceSlug={workspace.slug}
              role={role}
              permissions={catalog.permissions}
              canEdit={
                !role.isSystem &&
                !role.isDeleted &&
                canUpdateWorkspaceRolePermissions(workspace.permissions)
              }
            />
          ) : tab === "assigned-users" ? (
            <RoleDetailAssignedUsersTab
              workspace={workspace}
              role={role}
              onRoleAssignmentsChanged={detail.refetch}
            />
          ) : (
            <RoleDetailOverviewTab workspace={workspace} role={role} />
          )}
        </>
      )}
    </>
  );
};

const RoleTabNav = ({
  workspaceSlug,
  roleId,
  tab,
}: {
  workspaceSlug: string;
  roleId: string;
  tab: RoleDetailPaneProps["tab"];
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
