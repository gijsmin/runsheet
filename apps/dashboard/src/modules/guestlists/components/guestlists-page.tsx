import { useTranslation } from "@runsheet/i18n";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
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
import {
  type CreateCustomFieldInput,
  type CreateGuestlistInput,
  type UpdateCustomFieldInput,
  type UpdateGuestlistInput,
  useCustomFieldMutations,
  useGuestlistMutations,
  useGuestlists,
} from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";
import { GuestlistsView } from "@/modules/guestlists/components/guestlists-view";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";
import { filterGuestlists } from "@/modules/guestlists/lib/guestlist-filters";
import {
  GUESTLIST_FIELDS_TAB_SEGMENT,
  GUESTLIST_LIST_ROUTE_PATH,
  GUESTLIST_NEW_RESERVED_ID,
  type GuestlistEditorTab,
  parseGuestlistEditorRouteState,
} from "@/modules/guestlists/lib/guestlist-route-state";
import { usePlanCatalog } from "@/modules/workspaces/billing/api/use-plan-catalog";
import { useWorkspaceBilling } from "@/modules/workspaces/billing/api/use-workspace-billing";
import { useWorkspaceBillingUsage } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import { parsePlanLimitError } from "@/modules/workspaces/billing/lib/plan-limit-error";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type PendingGuestlistAction =
  | { kind: "select"; guestlistId: string }
  | { kind: "create" }
  | { kind: "close" }
  | { kind: "archive"; guestlistId: string }
  | { kind: "restore"; guestlistId: string };

/** Settings → Guestlists container: hooks + URL-driven state; delegates rendering to GuestlistsView. */
export const GuestlistsPage = () => {
  const t = useTranslation();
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
  const guestlistMutations = useGuestlistMutations(event.id);
  const fieldMutations = useCustomFieldMutations();
  const usageQuery = useWorkspaceBillingUsage(workspace.id);
  const billingQuery = useWorkspaceBilling(workspace.id);
  const planCatalog = usePlanCatalog();

  const currentPlan = planCatalog.plans?.find(
    (plan) => plan.key === billingQuery.billing?.planKey,
  );
  const customFieldsEnabled = currentPlan?.features.customFields ?? true;
  const guestlists = useMemo(
    () =>
      [...query.guestlists].sort(
        (left, right) => left.sortOrder - right.sortOrder,
      ),
    [query.guestlists],
  );
  const activeCount = guestlists.filter(
    (guestlist) => guestlist.status === "ACTIVE",
  ).length;
  const archivedCount = guestlists.length - activeCount;
  const limit = usageQuery.usage?.guestlistsPerEventLimit ?? null;
  const limitReached = limit !== null && activeCount >= limit;
  const selectedGuestlist =
    routeState.kind === "edit"
      ? (guestlists.find(
          (guestlist) => guestlist.id === routeState.guestlistId,
        ) ?? null)
      : null;
  const activeGuestlistId =
    routeState.kind === "edit" ? routeState.guestlistId : null;
  const filteredGuestlists = useMemo(
    () => filterGuestlists(guestlists, filter, search),
    [filter, guestlists, search],
  );
  const canCreate = canCreatePermission && !isArchived && !limitReached;
  const canUpdate = canUpdatePermission && !isArchived;
  const canArchive = canArchivePermission && !isArchived;
  const canRestore = canRestorePermission && !isArchived;
  const canReorder =
    canReorderPermission && !isArchived && filter !== "archived" && !search;
  const viewOnly =
    !isArchived &&
    !canCreatePermission &&
    !canUpdatePermission &&
    !canArchivePermission &&
    !canRestorePermission &&
    !canReorderPermission &&
    !canManageFieldsPermission;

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

  const handleMutationError = (error: unknown) => {
    const planError = parsePlanLimitError(coerceAppError(error));
    if (planError) {
      toast.error(t("guestlists.plan.limitToast"));
      return;
    }
    toast.error(t("guestlists.errors.unknown"));
  };

  const reorderGuestlists = async (guestlistIds: string[]) => {
    try {
      await guestlistMutations.reorderGuestlists(guestlistIds);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const archiveGuestlist = async (guestlistId: string) => {
    try {
      await guestlistMutations.archiveGuestlist(guestlistId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const restoreGuestlist = async (guestlistId: string) => {
    try {
      await guestlistMutations.restoreGuestlist(guestlistId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const createGuestlist = async (input: CreateGuestlistInput) => {
    const created = await guestlistMutations.createGuestlist(input);
    refetchGuestlists();
    if (created) {
      goGuestlists(created.id);
    } else {
      goGuestlists();
    }
  };

  const updateGuestlist = async (
    guestlistId: string,
    input: UpdateGuestlistInput,
  ) => {
    await guestlistMutations.updateGuestlist(guestlistId, input);
    refetchGuestlists();
  };

  const createCustomField = async (input: CreateCustomFieldInput) => {
    if (!selectedGuestlist) return;
    await fieldMutations.createCustomField(selectedGuestlist.id, input);
    refetchGuestlists();
  };

  const updateCustomField = async (
    customFieldId: string,
    input: UpdateCustomFieldInput,
  ) => {
    await fieldMutations.updateCustomField(customFieldId, input);
    refetchGuestlists();
  };

  const archiveCustomField = async (fieldId: string) => {
    try {
      await fieldMutations.archiveCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const restoreCustomField = async (fieldId: string) => {
    try {
      await fieldMutations.restoreCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const archiveCustomFieldFromDrawer = async (fieldId: string) => {
    try {
      await fieldMutations.archiveCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
      throw error;
    }
  };

  const restoreCustomFieldFromDrawer = async (fieldId: string) => {
    try {
      await fieldMutations.restoreCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
      throw error;
    }
  };

  const reorderCustomFields = async (fieldIds: string[]) => {
    if (!selectedGuestlist) return;
    try {
      await fieldMutations.reorderCustomFields(selectedGuestlist.id, fieldIds);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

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
        await archiveGuestlist(action.guestlistId);
        return;
      case "restore":
        await restoreGuestlist(action.guestlistId);
        return;
    }
  };

  const actionWouldDiscardDetails = (
    action: PendingGuestlistAction,
  ): boolean => {
    if (!detailsDirty) return false;
    if (action.kind === "select") {
      return (
        routeState.kind === "create" ||
        (routeState.kind === "edit" &&
          action.guestlistId !== routeState.guestlistId)
      );
    }
    if (action.kind === "create") return true;
    if (action.kind === "close") return true;
    return (
      routeState.kind === "edit" &&
      action.guestlistId === routeState.guestlistId
    );
  };

  const requestGuestlistAction = (action: PendingGuestlistAction): void => {
    if (
      action.kind === "select" &&
      routeState.kind === "edit" &&
      action.guestlistId === routeState.guestlistId
    ) {
      return;
    }
    if (actionWouldDiscardDetails(action)) {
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

  const detailMode: GuestlistDetailMode =
    routeState.kind === "create"
      ? { kind: "create" }
      : selectedGuestlist
        ? { kind: "edit", guestlist: selectedGuestlist }
        : routeState.kind === "edit"
          ? // Guard against showing not-found while the initial list is loading.
            query.fetching && guestlists.length === 0
            ? { kind: "empty" }
            : { kind: "not-found" }
          : { kind: "empty" };

  const activeTab: GuestlistEditorTab =
    routeState.kind === "edit" ? routeState.tab : "details";

  // The "New guestlist" button lives in the main pane topbar (rendered by
  // GuestlistsView); only shown when there are guestlists — the empty state
  // owns its own create CTA.
  const hasGuestlists = guestlists.length > 0;

  return (
    <GuestlistsView
      workspaceSlug={workspace.slug}
      eventName={event.name}
      isArchived={isArchived}
      canView={canView}
      viewOnly={viewOnly}
      hasGuestlists={hasGuestlists}
      canCreate={canCreate}
      canUpdate={canUpdate}
      canArchive={canArchive}
      canRestore={canRestore}
      canReorder={canReorder}
      canReadFields={canReadFields}
      canManageFields={canManageFieldsPermission}
      customFieldsEnabled={customFieldsEnabled}
      guestlists={guestlists}
      filteredGuestlists={filteredGuestlists}
      selectedGuestlist={selectedGuestlist}
      activeGuestlistId={activeGuestlistId}
      detailMode={detailMode}
      tab={activeTab}
      activeCount={activeCount}
      archivedCount={archivedCount}
      filter={filter}
      search={search}
      limit={limit}
      limitReached={limitReached}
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
        void reorderGuestlists(guestlistIds)
      }
      onCancelCreate={() => requestGuestlistAction({ kind: "close" })}
      onCloseEditor={() => requestGuestlistAction({ kind: "close" })}
      onChangeTab={handleChangeTab}
      onCreateGuestlist={createGuestlist}
      onUpdateGuestlist={updateGuestlist}
      onDirtyChange={setDetailsDirty}
      onOpenFieldCreateDrawer={() => setFieldDrawer({ kind: "create" })}
      onOpenFieldEditDrawer={(field) => setFieldDrawer({ kind: "edit", field })}
      onArchiveField={(fieldId) => void archiveCustomField(fieldId)}
      onRestoreField={(fieldId) => void restoreCustomField(fieldId)}
      onReorderFields={(fieldIds) => void reorderCustomFields(fieldIds)}
      onCreateFieldFromDrawer={createCustomField}
      onUpdateFieldFromDrawer={updateCustomField}
      onArchiveFieldFromDrawer={archiveCustomFieldFromDrawer}
      onRestoreFieldFromDrawer={restoreCustomFieldFromDrawer}
      onCloseFieldDrawer={() => setFieldDrawer({ kind: "closed" })}
      onDiscardOpenChange={(open) => {
        if (!open) setPendingDiscardAction(null);
      }}
      onConfirmDiscard={confirmDiscardAndRunAction}
      onCancelDiscard={() => setPendingDiscardAction(null)}
    />
  );
};
