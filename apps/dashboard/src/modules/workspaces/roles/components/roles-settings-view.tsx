import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import type {
  RoleScopeFilter,
  WorkspaceRoleRow,
} from "@/modules/workspaces/roles/api/use-roles";
import {
  type RoleSortKey,
  RolesFilterBar,
  RolesScopeTabs,
  type RoleTypeFilter,
  toSearchScope,
} from "./roles-settings-filters";
import {
  type RoleRow,
  RoleTable,
  RoleTableSkeleton,
} from "./roles-settings-table";

type ScopeCounts = { WORKSPACE: number; EVENT: number };
type TypeCounts = { all: number; system: number; custom: number };

type RolesSettingsViewProps = {
  workspaceSlug: string;
  scope: RoleScopeFilter;
  onScopeChange: (scope: RoleScopeFilter) => void;
  scopeCounts: ScopeCounts;
  search: string;
  onSearchChange: (search: string) => void;
  typeFilter: RoleTypeFilter;
  onTypeFilterChange: (typeFilter: RoleTypeFilter) => void;
  sort: RoleSortKey;
  onSortChange: (sort: RoleSortKey) => void;
  typeCounts: TypeCounts;
  visibleRoles: readonly WorkspaceRoleRow[];
  systemRows: RoleRow[];
  customRows: RoleRow[];
  isFiltered: boolean;
  isInitialLoading: boolean;
  hasError: boolean;
  permissionCatalog: readonly { key: string }[];
  selectedRoleId?: string | null | undefined;
  totalScopeRoles: number;
  canCreate: boolean;
  detailPane: ReactNode;
  detailActive: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
};

/**
 * Settings → Roles view. Renders the full-width collection main pane (topbar +
 * scope tabs + filter bar + table) inside the workspace layout, with the
 * route-driven role detail/create opening as a `WorkspaceSide` pane. The
 * matching container `RolesSettingsPage` owns the GraphQL hooks, permission
 * gate, filter state, and derivations.
 */
export const RolesSettingsView = ({
  workspaceSlug,
  scope,
  onScopeChange,
  scopeCounts,
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  sort,
  onSortChange,
  typeCounts,
  visibleRoles,
  systemRows,
  customRows,
  isFiltered,
  isInitialLoading,
  hasError,
  permissionCatalog,
  selectedRoleId,
  totalScopeRoles,
  canCreate,
  detailPane,
  detailActive,
  onRetry,
  onClearFilters,
}: RolesSettingsViewProps) => {
  const t = useTranslation();

  const mainPane = (
    <>
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        breadcrumbs={[
          { label: t("shell.breadcrumbs.settings") },
          { label: t("roles.list.title") },
        ]}
        action={
          canCreate ? (
            <Button
              size="sm"
              nativeButton={false}
              render={
                <Link
                  to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
                  params={{
                    workspaceSlug,
                    drawerSegment: "new",
                    drawerDetailSegment: undefined,
                    drawerTabSegment: undefined,
                  }}
                  search={{ scope: toSearchScope(scope) }}
                />
              }
            >
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              {t("roles.list.create")}
            </Button>
          ) : null
        }
      />
      <WorkspacePaneBody className="flex flex-col gap-0">
        <RolesScopeTabs
          scope={scope}
          scopeCounts={scopeCounts}
          onScopeChange={onScopeChange}
        />
        <RolesFilterBar
          search={search}
          typeFilter={typeFilter}
          sort={sort}
          typeCounts={typeCounts}
          onSearchChange={onSearchChange}
          onTypeFilterChange={onTypeFilterChange}
          onSortChange={onSortChange}
        />

        {hasError ? (
          <AlertMessage
            title={t("roles.list.errorTitle")}
            className="mx-5 mt-4"
          >
            <div className="flex flex-col gap-2">
              <span>{t("roles.list.errorDescription")}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={onRetry}
              >
                {t("roles.list.retry")}
              </Button>
            </div>
          </AlertMessage>
        ) : null}

        {isInitialLoading ? (
          <RoleTableSkeleton />
        ) : visibleRoles.length === 0 ? (
          <EmptyStateCard
            variant="panel"
            size="default"
            className="mx-5 mt-4"
            title={
              isFiltered
                ? t("roles.list.noResultsTitle")
                : t("roles.list.customEmptyTitle")
            }
            description={
              isFiltered
                ? t("roles.list.noResultsDescription")
                : t("roles.list.customEmptyDescription")
            }
            actions={
              isFiltered ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClearFilters}
                >
                  {t("roles.filters.clear")}
                </Button>
              ) : canCreate ? (
                <Button
                  nativeButton={false}
                  render={
                    <Link
                      to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
                      params={{
                        workspaceSlug,
                        drawerSegment: "new",
                        drawerDetailSegment: undefined,
                        drawerTabSegment: undefined,
                      }}
                      search={{ scope: toSearchScope(scope) }}
                    />
                  }
                >
                  {t("roles.list.customEmptyAction")}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <RoleTable
              workspaceSlug={workspaceSlug}
              selectedRoleId={selectedRoleId}
              systemRows={systemRows}
              customRows={customRows}
              permissionCatalog={permissionCatalog}
            />
            <div className="px-5 py-3 text-xxs text-text-3">
              {t("roles.list.showingCount", {
                shown: visibleRoles.length,
                total: totalScopeRoles,
              })}
            </div>
          </>
        )}
      </WorkspacePaneBody>
    </>
  );

  return (
    <WorkspaceDetailLayout
      mainPane={mainPane}
      detailPane={detailPane}
      detailActive={detailActive}
      sideClassName="w-[36rem] xl:w-[42rem]"
    />
  );
};
