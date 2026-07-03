import { useNavigate, useParams } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useDeferredDirtyAction } from "@/lib/deferred-dirty-action";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";
import type { GuestlistsViewProps } from "@/modules/guestlists/components/guestlists-view";
import { useGuestlistsPageActions } from "@/modules/guestlists/components/use-guestlists-page-actions";
import type { GuestlistListSearch } from "@/modules/guestlists/lib/guestlist-list-search";
import {
  guestlistActionWouldDiscardDetails,
  type PendingGuestlistAction,
} from "@/modules/guestlists/lib/guestlist-list-state";
import {
  GUESTLIST_FIELDS_TAB_SEGMENT,
  GUESTLIST_LIST_ROUTE_PATH,
  GUESTLIST_NEW_RESERVED_ID,
  type GuestlistEditorTab,
  parseGuestlistEditorRouteState,
} from "@/modules/guestlists/lib/guestlist-route-state";
import { buildGuestlistsPageModel } from "@/modules/guestlists/lib/guestlists-page-model";
import { usePlanCatalog } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { useWorkspaceBilling } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { useWorkspaceBillingUsage } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type UseGuestlistsPageControllerArgs = {
  /** Validated list search (filter + text) owned by the route file. */
  search: GuestlistListSearch;
  /** Update the current route's search in place. */
  onSearchChange: (search: GuestlistListSearch) => void;
};

export const useGuestlistsPageController = ({
  search: listSearch,
  onSearchChange,
}: UseGuestlistsPageControllerArgs): GuestlistsViewProps => {
  const workspace = useActiveWorkspace();
  const { event, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const params = useParams({ strict: false }) as {
    workspaceSlug?: string;
    eventSlug?: string;
    guestlistId?: string;
    tab?: string;
  };
  const navigate = useNavigate();
  const routeState = parseGuestlistEditorRouteState({
    guestlistId: params.guestlistId,
    tab: params.tab,
  });

  const { filter, search } = listSearch;
  // Keep the input bound to the immediate `search`; the heavy in-memory filter
  // (filterPageGuestlists over the full list) trails via the deferred value so
  // typing never blocks on re-filtering. Server does no filtering here.
  const deferredSearch = useDeferredValue(search);
  const setFilter = (nextFilter: GuestlistFilter) =>
    onSearchChange({ ...listSearch, filter: nextFilter });
  const setSearch = (nextSearch: string) =>
    onSearchChange({ ...listSearch, search: nextSearch });
  const [fieldDrawer, setFieldDrawer] = useState<CustomFieldDrawerMode>({
    kind: "closed",
  });
  const [detailsDirty, setDetailsDirty] = useState(false);

  const canView = permissions.includes("guestlist.view");
  const canCreatePermission = permissions.includes("guestlist.create");
  const canUpdatePermission = permissions.includes("guestlist.update");
  const canArchivePermission = permissions.includes("guestlist.archive");
  const canRestorePermission = permissions.includes("guestlist.restore");
  const canReorderPermission = permissions.includes("guestlist.reorder");
  const canReadFields = permissions.includes("guestlist.custom_fields.view");
  const canManageFieldsPermission = permissions.includes(
    "guestlist.custom_fields.manage",
  );

  const query = useGuestlists(
    event.id,
    { includeArchived: true },
    { paused: !canView },
  );
  const usageQuery = useWorkspaceBillingUsage(workspace.id);
  const billingQuery = useWorkspaceBilling(workspace.id);
  const planCatalog = usePlanCatalog();

  const currentPlan = planCatalog.plans?.find(
    (plan) => plan.key === billingQuery.billing?.planKey,
  );
  const customFieldsEnabled = currentPlan?.features.customFields ?? true;
  const limit = usageQuery.usage?.guestlistsPerEventLimit ?? null;
  const pageModel = useMemo(
    () =>
      buildGuestlistsPageModel({
        guestlists: query.guestlists,
        routeState,
        filter,
        search: deferredSearch,
        fetching: query.fetching,
        capabilities: {
          isArchived,
          guestlistsPerEventLimit: limit,
          canCreatePermission,
          canUpdatePermission,
          canArchivePermission,
          canRestorePermission,
          canReorderPermission,
          canManageFieldsPermission,
        },
      }),
    [
      canArchivePermission,
      canCreatePermission,
      canManageFieldsPermission,
      canReorderPermission,
      canRestorePermission,
      canUpdatePermission,
      deferredSearch,
      filter,
      isArchived,
      limit,
      query.fetching,
      query.guestlists,
      routeState,
    ],
  );

  const goGuestlists = (
    guestlistId?: string,
    tab?: typeof GUESTLIST_FIELDS_TAB_SEGMENT,
  ) => {
    void navigate({
      to: GUESTLIST_LIST_ROUTE_PATH,
      params: {
        workspaceSlug: workspace.slug,
        eventSlug: event.slug,
        guestlistId,
        tab,
      },
      // Keep the active list filter/search in the URL across selection changes.
      search: listSearch,
    });
  };

  useEffect(() => {
    if (routeState.kind === "create" && params.tab) {
      void navigate({
        to: GUESTLIST_LIST_ROUTE_PATH,
        params: {
          workspaceSlug: workspace.slug,
          eventSlug: event.slug,
          guestlistId: GUESTLIST_NEW_RESERVED_ID,
          tab: undefined,
        },
        search: listSearch,
        replace: true,
      });
    }
  }, [routeState.kind, params.tab, navigate, workspace.slug, event.slug]);

  const refetchGuestlists = () => {
    query.refetch({ requestPolicy: "network-only" });
    usageQuery.refetch({ requestPolicy: "network-only" });
  };

  const actions = useGuestlistsPageActions({
    eventId: event.id,
    selectedGuestlistId: pageModel.selectedGuestlist?.id ?? null,
    refetchGuestlists,
    goGuestlists,
  });

  const runGuestlistAction = async (
    action: PendingGuestlistAction,
  ): Promise<void> => {
    switch (action.kind) {
      case "select":
        goGuestlists(action.guestlistId);
        return;
      case "create":
        goGuestlists(GUESTLIST_NEW_RESERVED_ID);
        return;
      case "close":
        goGuestlists();
        return;
      case "archive":
        await actions.archiveGuestlist(action.guestlistId);
        return;
      case "restore":
        await actions.restoreGuestlist(action.guestlistId);
        return;
    }
  };

  const discardAction = useDeferredDirtyAction({
    runAction: runGuestlistAction,
    shouldDefer: (action: PendingGuestlistAction) =>
      guestlistActionWouldDiscardDetails({
        detailsDirty,
        routeState,
        action,
      }),
    shouldIgnore: (action: PendingGuestlistAction) =>
      action.kind === "select" &&
      routeState.kind === "edit" &&
      action.guestlistId === routeState.guestlistId,
  });

  const handleChangeTab = (tab: GuestlistEditorTab) => {
    if (routeState.kind !== "edit") return;
    goGuestlists(
      routeState.guestlistId,
      tab === "fields" ? GUESTLIST_FIELDS_TAB_SEGMENT : undefined,
    );
  };

  return {
    workspaceSlug: workspace.slug,
    eventName: event.name,
    isArchived,
    canView,
    viewOnly: pageModel.viewOnly,
    hasGuestlists: pageModel.hasGuestlists,
    canCreate: pageModel.canCreate,
    canUpdate: pageModel.canUpdate,
    canArchive: pageModel.canArchive,
    canRestore: pageModel.canRestore,
    canReorder: pageModel.canReorder,
    canReadFields,
    canManageFields: canManageFieldsPermission,
    customFieldsEnabled,
    guestlists: pageModel.guestlists,
    filteredGuestlists: pageModel.filteredGuestlists,
    selectedGuestlist: pageModel.selectedGuestlist,
    activeGuestlistId: pageModel.activeGuestlistId,
    detailMode: pageModel.detailMode,
    tab: pageModel.activeTab,
    activeCount: pageModel.activeCount,
    archivedCount: pageModel.archivedCount,
    filter,
    search,
    limit,
    limitReached: pageModel.limitReached,
    fetching: query.fetching,
    hasError: Boolean(query.error),
    fieldDrawer,
    pendingDiscardOpen: discardAction.pendingActionOpen,
    onSearchChange: setSearch,
    onFilterChange: setFilter,
    onSelectGuestlist: (guestlistId) =>
      discardAction.requestAction({ kind: "select", guestlistId }),
    onStartCreate: () => discardAction.requestAction({ kind: "create" }),
    onArchiveGuestlist: (guestlistId) =>
      discardAction.requestAction({ kind: "archive", guestlistId }),
    onRestoreGuestlist: (guestlistId) =>
      discardAction.requestAction({ kind: "restore", guestlistId }),
    onReorderGuestlists: (guestlistIds) =>
      actions.reorderGuestlists(guestlistIds),
    onCancelCreate: () => discardAction.requestAction({ kind: "close" }),
    onCloseEditor: () => discardAction.requestAction({ kind: "close" }),
    onChangeTab: handleChangeTab,
    onCreateGuestlist: actions.createGuestlist,
    onUpdateGuestlist: actions.updateGuestlist,
    onDirtyChange: setDetailsDirty,
    onOpenFieldCreateDrawer: () => setFieldDrawer({ kind: "create" }),
    onOpenFieldEditDrawer: (field) => setFieldDrawer({ kind: "edit", field }),
    onArchiveField: (fieldId) => void actions.archiveCustomField(fieldId),
    onRestoreField: (fieldId) => void actions.restoreCustomField(fieldId),
    onReorderFields: (fieldIds) => void actions.reorderCustomFields(fieldIds),
    onCreateFieldFromDrawer: actions.createCustomField,
    onUpdateFieldFromDrawer: actions.updateCustomField,
    onArchiveFieldFromDrawer: actions.archiveCustomFieldFromDrawer,
    onRestoreFieldFromDrawer: actions.restoreCustomFieldFromDrawer,
    onCloseFieldDrawer: () => setFieldDrawer({ kind: "closed" }),
    onDiscardOpenChange: discardAction.handlePendingOpenChange,
    onConfirmDiscard: discardAction.confirmPendingAction,
    onCancelDiscard: discardAction.cancelPendingAction,
  };
};
