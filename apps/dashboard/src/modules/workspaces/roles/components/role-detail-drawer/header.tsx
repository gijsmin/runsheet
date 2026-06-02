import { useTranslation } from "@runsheet/i18n";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Link } from "@tanstack/react-router";
import { CopyIcon, KeyIcon, LockIcon, UsersIcon } from "lucide-react";
import {
  canCreateWorkspaceRoles,
  canDeleteWorkspaceRoles,
} from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { formatDate } from "@/modules/workspaces/roles/lib/role-detail-formatting";
import {
  getEnabledPermissionCount,
  getPermissionCountDenominator,
} from "@/modules/workspaces/roles/lib/role-permission-count";
import type { PermissionCatalogLike } from "@/modules/workspaces/roles/lib/scope-aware-key-filter";
import { RoleScopeBadge, RoleTypeBadge } from "../role-badges";
import { RoleDeleteAction } from "../role-delete-action";

type RoleDetailHeaderRole = NonNullable<
  ReturnType<typeof useRoleDetail>["role"]
>;

export const RoleDetailHeader = ({
  catalogPermissions,
  role,
  roleId,
  workspace,
  onClose,
}: {
  catalogPermissions: readonly PermissionCatalogLike[];
  role: RoleDetailHeaderRole;
  roleId: string;
  workspace: ActiveWorkspace;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const canDuplicate = canCreateWorkspaceRoles(workspace.permissions);
  return (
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
          <RoleDetailHeaderMeta
            catalogPermissions={catalogPermissions}
            role={role}
          />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canDuplicate ? (
            <DuplicateRoleButton
              workspaceSlug={workspace.slug}
              roleId={roleId}
              label={t("roles.drawer.duplicate")}
            />
          ) : null}
          {!role.isSystem &&
          !role.isDeleted &&
          canDeleteWorkspaceRoles(workspace.permissions) ? (
            <RoleDeleteAction role={role} workspace={workspace} />
          ) : null}
          <WorkspaceCloseButton
            onClick={onClose}
            label={t("roles.drawer.close")}
            className="hidden lg:inline-flex"
          />
        </div>
      </div>
      {role.isSystem ? (
        <RoleSystemAlert
          canDuplicate={canDuplicate}
          roleId={roleId}
          workspaceSlug={workspace.slug}
        />
      ) : null}
    </div>
  );
};

const RoleDetailHeaderMeta = ({
  catalogPermissions,
  role,
}: {
  catalogPermissions: readonly PermissionCatalogLike[];
  role: RoleDetailHeaderRole;
}) => {
  const t = useTranslation();
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xxs text-text-3">
      <span className="inline-flex items-center gap-1">
        <UsersIcon className="size-3 text-text-4" aria-hidden="true" />
        {t("roles.drawer.assignedUsers", {
          count: role.assignedMemberCount,
        })}
      </span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1">
        <KeyIcon className="size-3 text-text-4" aria-hidden="true" />
        {t("roles.drawer.permissions", {
          enabled: getEnabledPermissionCount(
            catalogPermissions,
            role.permissions.map((permission) => permission.key),
            role.scope,
          ),
          total: getPermissionCountDenominator(catalogPermissions, role.scope),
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
  );
};

const RoleSystemAlert = ({
  canDuplicate,
  roleId,
  workspaceSlug,
}: {
  canDuplicate: boolean;
  roleId: string;
  workspaceSlug: string;
}) => {
  const t = useTranslation();
  return (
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
        {canDuplicate ? (
          <DuplicateRoleButton
            workspaceSlug={workspaceSlug}
            roleId={roleId}
            label={t("roles.drawer.duplicate")}
            size="xs"
            className="mt-2 h-7 rounded-md px-2.5 text-xxs"
          />
        ) : null}
      </div>
    </div>
  );
};

const DuplicateRoleButton = ({
  className = "h-8 rounded-md px-3 text-xs",
  label,
  roleId,
  size,
  workspaceSlug,
}: {
  className?: string;
  label: string;
  roleId: string;
  size?: "xs";
  workspaceSlug: string;
}) => (
  <Button
    className={className}
    size={size}
    nativeButton={false}
    render={
      <Link
        to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
        params={{
          workspaceSlug,
          drawerSegment: roleId,
          drawerDetailSegment: "duplicate",
          drawerTabSegment: undefined,
        }}
      />
    }
  >
    <CopyIcon data-icon="inline-start" aria-hidden="true" />
    {label}
  </Button>
);
