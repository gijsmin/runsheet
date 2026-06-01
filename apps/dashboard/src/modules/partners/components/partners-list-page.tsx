import { useTranslation } from "@runsheet/i18n";
import { type ReactNode, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  canArchivePartners,
  canCreatePartners,
  canRestorePartners,
  canUpdatePartners,
  canViewPartnerContacts,
  canViewPartners,
} from "@/lib/permissions";
import { useArchivePartner } from "@/modules/partners/api/use-archive-partner";
import { usePartnerDetail } from "@/modules/partners/api/use-partner-detail";
import { usePartners } from "@/modules/partners/api/use-partners";
import { useRestorePartner } from "@/modules/partners/api/use-restore-partner";
import { PartnerDrawerFrame } from "@/modules/partners/components/partner-drawer";
import { PartnersListView } from "@/modules/partners/components/partners-list-view";
import {
  DEFAULT_PARTNERS_LIST_SEARCH,
  type PartnersDrawerRoute,
  type PartnersListSearch,
} from "@/modules/partners/lib/parse-partner-route";
import {
  countPartnerStatuses,
  filterPartnerRowsByTab,
  sortPartnerRows,
} from "@/modules/partners/lib/partner-list-filtering";
import {
  type PartnerListRow,
  toPartnerListRows,
} from "@/modules/partners/lib/partner-row-model";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type PartnerDrawerProps = {
  drawerRoute: PartnersDrawerRoute;
  onOpenCreate: () => void;
  onOpenDetail: (partnerId: string) => void;
  onOpenTab: (
    partnerId: string,
    tab: "details" | "contacts" | "activity",
  ) => void;
  onOpenEdit: (partnerId: string) => void;
  onOpenCreateContact: (partnerId: string) => void;
  onOpenEditContact: (partnerId: string, contactId: string) => void;
  onClose: () => void;
};

type PartnersListPageProps = {
  workspace: ActiveWorkspace;
  search: PartnersListSearch;
  selectedRowId: string | null;
  onSearchChange: (search: PartnersListSearch) => void;
  drawer: PartnerDrawerProps;
};

/** Workspace → Partners container: GraphQL hooks, permission gates, drawer data, and row actions. */
export const PartnersListPage = ({
  workspace,
  search,
  selectedRowId,
  onSearchChange,
  drawer,
}: PartnersListPageProps) => {
  const t = useTranslation();
  const permissionKeys = workspace.permissions;
  const canView =
    canViewPartners(permissionKeys) && canViewPartnerContacts(permissionKeys);
  const canCreate = canCreatePartners(permissionKeys);
  const canEdit = canUpdatePartners(permissionKeys);
  const canArchive = canArchivePartners(permissionKeys);
  const canRestore = canRestorePartners(permissionKeys);
  const { archivePartner } = useArchivePartner();
  const { restorePartner } = useRestorePartner();

  const partnersQuery = usePartners({
    workspaceId: workspace.id,
    filter: {
      includeArchived: true,
      search: search.search.trim() || null,
      type: search.type === "all" ? null : search.type,
    },
    pause: !canView,
  });
  const selectedPartnerId = getDrawerPartnerId(drawer.drawerRoute);
  const partnerQuery = usePartnerDetail({
    partnerId: selectedPartnerId,
    pause: !canView,
  });
  const refetchAll = useCallback(() => {
    partnersQuery.refetch();
    partnerQuery.refetch();
  }, [partnerQuery, partnersQuery]);

  const allRows = useMemo(
    () => toPartnerListRows(partnersQuery.partners),
    [partnersQuery.partners],
  );
  const counts = useMemo(() => countPartnerStatuses(allRows), [allRows]);
  const rows = useMemo(
    () => sortPartnerRows(filterPartnerRowsByTab(allRows, search.status)),
    [allRows, search.status],
  );

  const isFiltered =
    search.search.trim().length > 0 ||
    search.type !== "all" ||
    search.status !== DEFAULT_PARTNERS_LIST_SEARCH.status;

  const detailPane = renderPartnerDetail({
    workspace,
    drawer,
    partnerQuery,
    onChanged: refetchAll,
  });

  const rowActions = useMemo(
    () => ({
      canEdit,
      canArchive,
      canRestore,
      onViewDetails: (row: PartnerListRow) => drawer.onOpenDetail(row.id),
      onEdit: (row: PartnerListRow) => drawer.onOpenEdit(row.id),
      onArchive: (row: PartnerListRow) => {
        if (!globalThis.confirm(t("partners.drawer.archivePartnerBody"))) {
          return;
        }
        void archivePartner(row.id)
          .then(() => {
            toast.success(t("partners.toast.archived"));
            refetchAll();
          })
          .catch(() => toast.error(t("partners.errors.unknown")));
      },
      onRestore: (row: PartnerListRow) => {
        if (!globalThis.confirm(t("partners.drawer.restorePartnerBody"))) {
          return;
        }
        void restorePartner(row.id)
          .then(() => {
            toast.success(t("partners.toast.restored"));
            refetchAll();
          })
          .catch(() => toast.error(t("partners.errors.unknown")));
      },
    }),
    [
      archivePartner,
      canArchive,
      canEdit,
      canRestore,
      drawer,
      refetchAll,
      restorePartner,
      t,
    ],
  );

  return (
    <PartnersListView
      workspace={workspace}
      rows={rows}
      totalRowCount={allRows.length}
      counts={counts}
      isInitialLoading={
        canView && partnersQuery.fetching && allRows.length === 0
      }
      error={partnersQuery.error}
      search={search}
      selectedRowId={selectedRowId}
      isFiltered={isFiltered}
      canView={canView}
      canCreate={canCreate}
      rowActions={rowActions}
      detailPane={detailPane}
      detailActive={drawer.drawerRoute.kind !== "list"}
      onSearchChange={onSearchChange}
      onRefetch={refetchAll}
      onResetFilters={() => onSearchChange(DEFAULT_PARTNERS_LIST_SEARCH)}
      onCreate={drawer.onOpenCreate}
    />
  );
};

const getDrawerPartnerId = (
  drawerRoute: PartnersDrawerRoute,
): string | null => {
  switch (drawerRoute.kind) {
    case "partner":
    case "editPartner":
    case "createContact":
    case "editContact":
      return drawerRoute.partnerId;
    case "list":
    case "create":
      return null;
  }
};

const renderPartnerDetail = ({
  workspace,
  drawer,
  partnerQuery,
  onChanged,
}: {
  workspace: ActiveWorkspace;
  drawer: PartnerDrawerProps;
  partnerQuery: ReturnType<typeof usePartnerDetail>;
  onChanged: () => void;
}): ReactNode => {
  if (drawer.drawerRoute.kind === "list") return null;
  return (
    <PartnerDrawerFrame
      workspace={workspace}
      drawerRoute={drawer.drawerRoute}
      partnerQuery={partnerQuery}
      callbacks={{
        onClose: drawer.onClose,
        onOpenTab: drawer.onOpenTab,
        onOpenEdit: drawer.onOpenEdit,
        onOpenCreateContact: drawer.onOpenCreateContact,
        onOpenEditContact: drawer.onOpenEditContact,
        onCreated: drawer.onOpenDetail,
        onChanged,
      }}
    />
  );
};
