import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  canCreateWorkspaceRoles,
  canViewWorkspaceRoles,
} from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { usePermissionCatalog } from "@/modules/workspaces/roles/api/use-permission-catalog";
import {
  type RoleScopeFilter,
  useRoles,
  type WorkspaceRoleRow,
} from "@/modules/workspaces/roles/api/use-roles";
import { RolesSettingsView } from "@/modules/workspaces/roles/components/roles-settings-view";
import type { RoleSortKey, RoleTypeFilter } from "./roles-settings-filters";

type RolesSettingsPageProps = {
  workspace: ActiveWorkspace;
  detailPane: ReactNode;
  detailActive: boolean;
  selectedRoleId?: string | null | undefined;
};

/** Settings → Roles container: GraphQL hooks + filter state; delegates rendering to RolesSettingsView. */
export const RolesSettingsPage = ({
  workspace,
  detailPane,
  detailActive,
  selectedRoleId,
}: RolesSettingsPageProps) => {
  const t = useTranslation();
  const [scope, setScope] = useState<RoleScopeFilter>("WORKSPACE");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<RoleTypeFilter>("all");
  const [sort, setSort] = useState<RoleSortKey>("name");
  const rolesQuery = useRoles(workspace.id);
  const catalogQuery = usePermissionCatalog(workspace.id);
  const canView = canViewWorkspaceRoles(workspace.permissions);
  const canCreate = canCreateWorkspaceRoles(workspace.permissions);

  const activeScopeRoles = useMemo(
    () =>
      rolesQuery.roles.filter(
        (role) => !role.isDeleted && role.scope === scope,
      ),
    [rolesQuery.roles, scope],
  );
  const visibleRoles = useMemo(
    () =>
      activeScopeRoles
        .filter((role) => {
          if (typeFilter === "system") return role.isSystem;
          if (typeFilter === "custom") return !role.isSystem;
          return true;
        })
        .filter((role) => matchesSearch(role, search))
        .sort((left, right) => compareRoles(left, right, sort))
        .map((role) => ({
          ...role,
          group: role.isSystem ? ("system" as const) : ("custom" as const),
        })),
    [activeScopeRoles, search, sort, typeFilter],
  );
  const scopeCounts = useMemo(
    () => ({
      WORKSPACE: rolesQuery.roles.filter(
        (role) => !role.isDeleted && role.scope === "WORKSPACE",
      ).length,
      EVENT: rolesQuery.roles.filter(
        (role) => !role.isDeleted && role.scope === "EVENT",
      ).length,
    }),
    [rolesQuery.roles],
  );
  const typeCounts = useMemo(
    () => ({
      all: activeScopeRoles.length,
      system: activeScopeRoles.filter((role) => role.isSystem).length,
      custom: activeScopeRoles.filter((role) => !role.isSystem).length,
    }),
    [activeScopeRoles],
  );
  const systemRows = visibleRoles.filter((role) => role.group === "system");
  const customRows = visibleRoles.filter((role) => role.group === "custom");
  const isFiltered =
    search.trim().length > 0 || typeFilter !== "all" || sort !== "name";

  if (!canView) {
    return (
      <WorkspaceRoot>
        <WorkspaceMain pane="main" className="flex-1">
          <WorkspacePaneBody className="grid place-items-center p-8">
            <AlertMessage title={t("roles.errors.permissionDenied")}>
              {t("roles.errors.permissionDenied")}
            </AlertMessage>
          </WorkspacePaneBody>
        </WorkspaceMain>
      </WorkspaceRoot>
    );
  }

  return (
    <RolesSettingsView
      workspaceSlug={workspace.slug}
      scope={scope}
      onScopeChange={setScope}
      scopeCounts={scopeCounts}
      search={search}
      onSearchChange={setSearch}
      typeFilter={typeFilter}
      onTypeFilterChange={setTypeFilter}
      sort={sort}
      onSortChange={setSort}
      typeCounts={typeCounts}
      visibleRoles={visibleRoles}
      systemRows={systemRows}
      customRows={customRows}
      isFiltered={isFiltered}
      isInitialLoading={rolesQuery.fetching && rolesQuery.roles.length === 0}
      hasError={Boolean(rolesQuery.error || catalogQuery.error)}
      permissionCatalog={catalogQuery.permissions}
      selectedRoleId={selectedRoleId}
      totalScopeRoles={activeScopeRoles.length}
      canCreate={canCreate}
      detailPane={detailPane}
      detailActive={detailActive}
      onRetry={() => {
        rolesQuery.refetch();
        catalogQuery.refetch();
      }}
      onClearFilters={() => {
        setSearch("");
        setTypeFilter("all");
        setSort("name");
      }}
    />
  );
};

const matchesSearch = (role: WorkspaceRoleRow, search: string): boolean => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return (
    role.name.toLowerCase().includes(query) ||
    (role.description?.toLowerCase().includes(query) ?? false)
  );
};

const compareRoles = (
  left: WorkspaceRoleRow,
  right: WorkspaceRoleRow,
  sort: RoleSortKey,
): number => {
  if (sort === "assigned") {
    return right.assignedMemberCount - left.assignedMemberCount;
  }
  if (sort === "updated") {
    return (
      new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
    );
  }
  return left.name.localeCompare(right.name);
};
