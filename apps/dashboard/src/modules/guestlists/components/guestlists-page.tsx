import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  canArchiveGuestlists,
  canCreateGuestlists,
  canManageGuestlistCustomFields,
  canReorderGuestlists,
  canRestoreGuestlists,
  canUpdateGuestlists,
  canViewGuestlistCustomFields,
  canViewGuestlists,
} from "@/lib/permissions";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useGuestlists } from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";
import { GuestlistsView } from "@/modules/guestlists/components/guestlists-view";
import { useGuestlistsPageActions } from "@/modules/guestlists/components/use-guestlists-page-actions";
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

/** Settings → Guestlists container: hooks + URL-driven state; delegates rendering to GuestlistsView. */
export const GuestlistsPage = () => {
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

  const [filter, setFilter] = useState<GuestlistFilter>("active");
  const [search, setSearch] = useState("");
  const [fieldDrawer, setFieldDrawer] = useState<CustomFieldDrawerMode>({
    kind: "closed",
  });
  const [detailsDirty, setDetailsDirty] = useState(false);
  const [pendingDiscardAction, setPendingDiscardAction] =
    useState<PendingGuestlistAction | null>(null);

  const canView = canViewGuestlists(permissions);
  const canCreatePermission = canCreateGuestlists(permissions);
  const canUpdatePermission = canUpdateGuestlists(permissions);
  const canArchivePermission = canArchiveGuestlists(permissions);
  const canRestorePermission = canRestoreGuestlists(permissions);
  const canReorderPermission = canReorderGuestlists(permissions);
  const canReadFields = canViewGuestlistCustomFields(permissions);
  const canManageFieldsPermission = canManageGuestlistCustomFields(permissions);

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
        search,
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
      filter,
      isArchived,
      limit,
      query.fetching,
      query.guestlists,
      routeState,
      search,
    ],
  );

  const goGuestlists = (
    guestlistId?: string,
    tab?: typeof GUESTLIST_FIELDS_TAB_SEGMENT,
  ) => {
    navigate({
      to: GUESTLIST_LIST_ROUTE_PATH,
      params: {
        workspaceSlug: workspace.slug,
        eventSlug: event.slug,
        guestlistId,
        tab,
      },
    });
  };

  // Custom fields only exist after a guestlist is saved, so `/new/fields`
  // collapses to create + details; drop the stray tab segment from the URL.
  useEffect(() => {
    if (routeState.kind === "create" && params.tab) {
      navigate({
        to: GUESTLIST_LIST_ROUTE_PATH,
        params: {
          workspaceSlug: workspace.slug,
          eventSlug: event.slug,
          guestlistId: GUESTLIST_NEW_RESERVED_ID,
          tab: undefined,
        },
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

  const requestGuestlistAction = (action: PendingGuestlistAction): void => {
    if (
      action.kind === "select" &&
      routeState.kind === "edit" &&
      action.guestlistId === routeState.guestlistId
    ) {
      return;
    }
    if (
      guestlistActionWouldDiscardDetails({
        detailsDirty,
        routeState,
        action,
      })
    ) {
      setPendingDiscardAction(action);
      return;
    }
    void runGuestlistAction(action);
  };

  const confirmDiscardAndRunAction = () => {
    const action = pendingDiscardAction;
    setPendingDiscardAction(null);
    if (action) void runGuestlistAction(action);
  };

  const handleChangeTab = (tab: GuestlistEditorTab) => {
    if (routeState.kind !== "edit") return;
    goGuestlists(
      routeState.guestlistId,
      tab === "fields" ? GUESTLIST_FIELDS_TAB_SEGMENT : undefined,
    );
  };

  return (
    <GuestlistsView
      workspaceSlug={workspace.slug}
      eventName={event.name}
      isArchived={isArchived}
      canView={canView}
      viewOnly={pageModel.viewOnly}
      hasGuestlists={pageModel.hasGuestlists}
      canCreate={pageModel.canCreate}
      canUpdate={pageModel.canUpdate}
      canArchive={pageModel.canArchive}
      canRestore={pageModel.canRestore}
      canReorder={pageModel.canReorder}
      canReadFields={canReadFields}
      canManageFields={canManageFieldsPermission}
      customFieldsEnabled={customFieldsEnabled}
      guestlists={pageModel.guestlists}
      filteredGuestlists={pageModel.filteredGuestlists}
      selectedGuestlist={pageModel.selectedGuestlist}
      activeGuestlistId={pageModel.activeGuestlistId}
      detailMode={pageModel.detailMode}
      tab={pageModel.activeTab}
      activeCount={pageModel.activeCount}
      archivedCount={pageModel.archivedCount}
      filter={filter}
      search={search}
      limit={limit}
      limitReached={pageModel.limitReached}
      fetching={query.fetching}
      hasError={Boolean(query.error)}
      fieldDrawer={fieldDrawer}
      pendingDiscardOpen={pendingDiscardAction !== null}
      onSearchChange={setSearch}
      onFilterChange={setFilter}
      onSelectGuestlist={(guestlistId) =>
        requestGuestlistAction({ kind: "select", guestlistId })
      }
      onStartCreate={() => requestGuestlistAction({ kind: "create" })}
      onArchiveGuestlist={(guestlistId) =>
        requestGuestlistAction({ kind: "archive", guestlistId })
      }
      onRestoreGuestlist={(guestlistId) =>
        requestGuestlistAction({ kind: "restore", guestlistId })
      }
      onReorderGuestlists={(guestlistIds) =>
        void actions.reorderGuestlists(guestlistIds)
      }
      onCancelCreate={() => requestGuestlistAction({ kind: "close" })}
      onCloseEditor={() => requestGuestlistAction({ kind: "close" })}
      onChangeTab={handleChangeTab}
      onCreateGuestlist={actions.createGuestlist}
      onUpdateGuestlist={actions.updateGuestlist}
      onDirtyChange={setDetailsDirty}
      onOpenFieldCreateDrawer={() => setFieldDrawer({ kind: "create" })}
      onOpenFieldEditDrawer={(field) => setFieldDrawer({ kind: "edit", field })}
      onArchiveField={(fieldId) => void actions.archiveCustomField(fieldId)}
      onRestoreField={(fieldId) => void actions.restoreCustomField(fieldId)}
      onReorderFields={(fieldIds) => void actions.reorderCustomFields(fieldIds)}
      onCreateFieldFromDrawer={actions.createCustomField}
      onUpdateFieldFromDrawer={actions.updateCustomField}
      onArchiveFieldFromDrawer={actions.archiveCustomFieldFromDrawer}
      onRestoreFieldFromDrawer={actions.restoreCustomFieldFromDrawer}
      onCloseFieldDrawer={() => setFieldDrawer({ kind: "closed" })}
      onDiscardOpenChange={(open) => {
        if (!open) setPendingDiscardAction(null);
      }}
      onConfirmDiscard={confirmDiscardAndRunAction}
      onCancelDiscard={() => setPendingDiscardAction(null)}
    />
  );
};
