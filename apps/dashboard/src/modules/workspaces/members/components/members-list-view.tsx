import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import { DataTable, useDataTable } from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { WorkspaceDetailLayout } from "@/components/layout/workspace-detail-layout";
import { DataTableCountFooter } from "@/components/tables/data-table-count-footer";
import { SELECTED_ROW_ACCENT_CLASS_NAME } from "@/components/tables/selected-row-accent";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { InviteMemberDialog } from "@/modules/workspaces/invitations/components/invite-member-dialog";
import {
  getErrorDescription,
  getMembersListRowId,
  MemberMobileRow,
  useMembersTableColumns,
} from "@/modules/workspaces/members/components/members-list-table";
import { MembersToolbar } from "@/modules/workspaces/members/components/members-list-toolbar";
import {
  DEFAULT_MEMBER_LIST_FILTERS,
  type MemberListSortKey,
} from "@/modules/workspaces/members/lib/member-list-filtering";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";
import type { MembersListSearch } from "@/modules/workspaces/members/lib/members-list-search";

type MembersListViewProps = {
  workspace: ActiveWorkspace;
  viewerId: string;
  rows: readonly MembersListRow[];
  totalRowCount: number;
  isInitialLoading: boolean;
  error: unknown;
  search: MembersListSearch;
  selectedRowId: string | null;
  isFiltered: boolean;
  canInvite: boolean;
  roles: readonly { id: string; name: string }[];
  detailPane: ReactNode;
  detailActive: boolean;
  onSearchChange: (search: MembersListSearch) => void;
  onRefetch: () => void;
  onInviteSuccess: () => void;
};

/**
 * Workspace members list view. Renders the page header, toolbar, data
 * table, and footer from resolved props. The matching container
 * `MembersListPage` owns the GraphQL hooks and resolves the drawer's
 * member/invitation data so leaf tabs receive explicit props.
 */
export const MembersListView = ({
  workspace,
  viewerId,
  rows,
  totalRowCount,
  isInitialLoading,
  error,
  search,
  selectedRowId,
  isFiltered,
  canInvite,
  roles,
  detailPane,
  detailActive,
  onSearchChange,
  onRefetch,
  onInviteSuccess,
}: MembersListViewProps) => {
  const t = useTranslation();
  const columns = useMembersTableColumns(viewerId);
  const table = useDataTable<MembersListRow, MemberListSortKey>({
    name: "members",
    rows,
    columns,
    totalCount: totalRowCount,
    isInitialLoading,
    error,
    sorting: {
      key: search.sort,
      direction: search.dir,
    },
    onSortingChange: (sorting) => {
      onSearchChange({
        ...search,
        sort: sorting.key,
        dir: sorting.direction,
      });
    },
    refetch: onRefetch,
    getRowId: getMembersListRowId,
    rowComponent: Link,
    getRowProps: (row) => {
      const rowId = getMembersListRowId(row);
      const selected = rowId === selectedRowId;
      const activeRowProps = {
        "aria-current": selected ? ("page" as const) : undefined,
        className: cn(
          "relative",
          selected &&
            `bg-hover dark:bg-hover ${SELECTED_ROW_ACCENT_CLASS_NAME}`,
        ),
      };

      return row.kind === "member"
        ? {
            ...activeRowProps,
            to: "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
            params: {
              workspaceSlug: workspace.slug,
              drawerSegment: row.id,
              drawerDetailSegment: undefined,
              drawerTabSegment: undefined,
            },
            search: (current: unknown) => current,
          }
        : {
            ...activeRowProps,
            to: "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
            params: {
              workspaceSlug: workspace.slug,
              drawerSegment: "invitations",
              drawerDetailSegment: row.id,
              drawerTabSegment: undefined,
            },
            search: (current: unknown) => current,
          };
    },
    mobileRow: ({ row }) => <MemberMobileRow row={row} />,
    headerClassName: "bg-surface-2 px-5 py-3 font-semibold tracking-[0.08em]",
    rowClassName: "min-h-[64px] px-5 py-3 text-xs",
    mobileRowClassName: "px-5 py-4",
  });

  const emptyActions = (
    <Button
      type="button"
      variant="outline"
      onClick={() => onSearchChange(DEFAULT_MEMBER_LIST_FILTERS)}
    >
      {t("members.list.resetFilters")}
    </Button>
  );

  const mainPane = (
    <>
      <WorkspacePaneTopbar
        showSidebarTrigger
        sidebarTriggerLabel={t("shell.topbar.openSidebar")}
        breadcrumbs={[{ label: t("members.list.title") }]}
        action={
          canInvite ? (
            <InviteMemberDialog
              workspace={workspace}
              roles={roles}
              onSuccess={onInviteSuccess}
            />
          ) : null
        }
      />
      <WorkspacePaneBody>
        <DataTable.Root instance={table} variant="full" className="gap-0">
          <MembersToolbar
            search={search}
            roles={roles}
            onSearchChange={onSearchChange}
          />
          <DataTable.Body>
            <DataTable.ErrorState
              title={t("members.list.errorTitle")}
              description={(err) => getErrorDescription(err, t)}
              retryLabel={t("members.list.retry")}
            />
            <DataTable.EmptyState
              isFiltered={isFiltered}
              empty={{
                title: t("members.list.noResultsTitle"),
                description: t("members.list.noResultsDescription"),
                actions: emptyActions,
              }}
              filtered={{
                title: t("members.list.noResultsTitle"),
                description: t("members.list.noResultsDescription"),
                actions: emptyActions,
              }}
            />
            <DataTable.Table />
          </DataTable.Body>
          <DataTableCountFooter
            className="hidden px-5 py-3 text-xxs text-text-3 md:flex"
            summary={t("members.list.showingCount", {
              shown: rows.length,
              total: totalRowCount,
            })}
          />
        </DataTable.Root>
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
