import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeftIcon } from "lucide-react";
import { canUpdateWorkspaceRolePermissions } from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { usePermissionCatalog } from "@/modules/workspaces/roles/api/use-permission-catalog";
import { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { RoleDetailAssignedUsersTab } from "./role-detail-assigned-users-tab";
import { RoleDetailHeader } from "./role-detail-drawer/header";
import {
  type RoleDetailTab,
  RoleDetailTabNav,
} from "./role-detail-drawer/tab-nav";
import { RoleDetailOverviewTab } from "./role-detail-overview-tab";
import { RoleDetailPermissionsTab } from "./role-detail-permissions-tab";

type RoleDetailPaneProps = {
  workspace: ActiveWorkspace;
  roleId: string;
  tab: RoleDetailTab;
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
          <RoleDetailHeader
            catalogPermissions={catalog.permissions}
            role={role}
            roleId={roleId}
            workspace={workspace}
            onClose={() => void close()}
          />
          <div className="shrink-0 border-border-1 border-b px-[22px]">
            <RoleDetailTabNav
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
